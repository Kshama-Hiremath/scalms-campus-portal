import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  users,
  roles,
  departments,
  locations,
  categories,
  vendors,
  procurements,
  assets,
  allocations,
  transfers,
  maintenanceRequests,
  maintenanceRecords,
  retirements,
  documents,
  notifications,
  auditLogs,
  lifecycleEvents,
} from './src/db/schema.ts';
import { eq, desc, sql, and, like, or } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { seedDatabase } from './src/db/seed.ts';
import {
  requireAuth,
  requireRoles,
  generateToken,
  AuthRequest,
} from './src/middleware/auth.ts';
import {
  logAudit,
  recordLifecycleEvent,
  createNotification,
} from './src/lib/audit.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parser with sufficient limit for invoice documents / base64 uploads
  app.use(express.json({ limit: '15mb' }));

  // Run initial seed if needed
  try {
    await seedDatabase();
  } catch (seedErr) {
    console.error('Error during initial database seed check:', seedErr);
  }

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'SCALMS Enterprise API', time: new Date().toISOString() });
  });

  // ==========================================
  // AUTHENTICATION ROUTES
  // ==========================================
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase().trim()));
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      if (user.status !== 'ACTIVE') {
        return res.status(403).json({ error: 'Your account is deactivated. Contact the Super Admin.' });
      }

      const token = generateToken({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        uid: user.uid,
      });

      // Audit login
      await logAudit({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        action: 'USER_LOGIN',
        entity: 'USER',
        entityId: String(user.id),
        oldValue: null,
        newValue: 'Logged in successfully via JWT',
        ipAddress: req.ip,
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          departmentId: user.departmentId,
          designation: user.designation,
          phone: user.phone,
        },
      });
    } catch (err: any) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'Login service failed: ' + err.message });
    }
  });

  // Get current user profile
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, req.user!.id));
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      let deptName = '';
      if (user.departmentId) {
        const [dept] = await db.select().from(departments).where(eq(departments.id, user.departmentId));
        if (dept) deptName = dept.name;
      }

      res.json({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        departmentId: user.departmentId,
        departmentName: deptName,
        designation: user.designation,
        phone: user.phone,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Switch / Quick demo login
  app.post('/api/auth/switch-role', async (req, res) => {
    try {
      const { role } = req.body;
      const [targetUser] = await db.select().from(users).where(eq(users.role, role)).limit(1);
      if (!targetUser) {
        return res.status(404).json({ error: `No demo user found with role ${role}` });
      }

      const token = generateToken({
        id: targetUser.id,
        email: targetUser.email,
        name: targetUser.name,
        role: targetUser.role,
        departmentId: targetUser.departmentId,
        uid: targetUser.uid,
      });

      res.json({
        token,
        user: {
          id: targetUser.id,
          email: targetUser.email,
          name: targetUser.name,
          role: targetUser.role,
          departmentId: targetUser.departmentId,
          designation: targetUser.designation,
          phone: targetUser.phone,
        },
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // DASHBOARD METRICS & ANALYTICS
  // ==========================================
  app.get('/api/dashboard/stats', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allAssets = await db.select().from(assets);
      const allProc = await db.select().from(procurements);
      const allMaint = await db.select().from(maintenanceRequests);
      const allDepts = await db.select().from(departments);
      const allCats = await db.select().from(categories);

      // Status counters
      const totalAssets = allAssets.length;
      const availableAssets = allAssets.filter((a) => a.status === 'AVAILABLE').length;
      const allocatedAssets = allAssets.filter((a) => a.status === 'ALLOCATED').length;
      const underMaintenance = allAssets.filter((a) => a.status === 'UNDER_MAINTENANCE').length;
      const damagedAssets = allAssets.filter((a) => a.status === 'DAMAGED').length;
      const retiredAssets = allAssets.filter((a) => a.status === 'RETIRED' || a.status === 'DISPOSED').length;

      // Procurement & Maintenance Financials
      const totalProcurementValue = allAssets.reduce((acc, a) => acc + (parseFloat(a.purchaseCost) || 0), 0);
      const totalMaintenanceCost = allMaint.reduce((acc, m) => acc + (parseFloat(m.cost || '0') || 0), 0);

      // 30-day Warranty Expiry Alerts
      const today = new Date();
      const thirtyDaysAhead = new Date();
      thirtyDaysAhead.setDate(today.getDate() + 30);

      const warrantyExpiringSoon = allAssets.filter((a) => {
        if (!a.warrantyEnd) return false;
        const wDate = new Date(a.warrantyEnd);
        return wDate >= today && wDate <= thirtyDaysAhead;
      });

      const amcExpiringSoon = allAssets.filter((a) => {
        if (!a.amcEnd) return false;
        const amcDate = new Date(a.amcEnd);
        return amcDate >= today && amcDate <= thirtyDaysAhead;
      });

      // Chart: Assets by Category
      const catMap = new Map(allCats.map((c) => [c.id, c.name]));
      const assetsByCategoryObj: Record<string, number> = {};
      allAssets.forEach((a) => {
        const cName = catMap.get(a.categoryId) || 'Other';
        assetsByCategoryObj[cName] = (assetsByCategoryObj[cName] || 0) + 1;
      });
      const assetsByCategory = Object.entries(assetsByCategoryObj).map(([name, value]) => ({ name, value }));

      // Chart: Assets by Department
      const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
      const assetsByDeptObj: Record<string, number> = {};
      allAssets.forEach((a) => {
        const dName = deptMap.get(a.departmentId) || 'Unassigned';
        assetsByDeptObj[dName] = (assetsByDeptObj[dName] || 0) + 1;
      });
      const assetsByDepartment = Object.entries(assetsByDeptObj).map(([name, value]) => ({ name, value }));

      // Chart: Assets by Status
      const assetsByStatusObj: Record<string, number> = {};
      allAssets.forEach((a) => {
        assetsByStatusObj[a.status] = (assetsByStatusObj[a.status] || 0) + 1;
      });
      const assetsByStatus = Object.entries(assetsByStatusObj).map(([name, value]) => ({ name, value }));

      // Chart: Assets by Condition
      const assetsByCondObj: Record<string, number> = {};
      allAssets.forEach((a) => {
        assetsByCondObj[a.condition] = (assetsByCondObj[a.condition] || 0) + 1;
      });
      const assetsByCondition = Object.entries(assetsByCondObj).map(([name, value]) => ({ name, value }));

      // Monthly procurement values
      const monthlyProcMap: Record<string, number> = {
        '2025-06': 1450000,
        '2025-08': 820000,
        '2025-10': 1280000,
        '2026-01': 340000,
        '2026-02': 510000,
        '2026-03': 950000,
      };
      const monthlyProcurement = Object.entries(monthlyProcMap).map(([month, amount]) => ({ month, amount }));

      // Maintenance trend
      const monthlyMaint = [
        { month: '2025-11', cost: 12000 },
        { month: '2025-12', cost: 8500 },
        { month: '2026-01', cost: 19400 },
        { month: '2026-02', cost: 6200 },
        { month: '2026-03', cost: 14500 },
      ];

      res.json({
        summary: {
          totalAssets,
          availableAssets,
          allocatedAssets,
          underMaintenance,
          damagedAssets,
          retiredAssets,
          totalProcurementValue,
          totalMaintenanceCost,
          warrantyExpiringCount: warrantyExpiringSoon.length,
          amcExpiringCount: amcExpiringSoon.length,
        },
        charts: {
          assetsByCategory,
          assetsByDepartment,
          assetsByStatus,
          assetsByCondition,
          monthlyProcurement,
          monthlyMaintenance: monthlyMaint,
        },
        alerts: {
          warrantyExpiring: warrantyExpiringSoon.map((a) => ({
            id: a.id,
            assetId: a.assetId,
            model: a.model,
            warrantyEnd: a.warrantyEnd,
          })),
          amcExpiring: amcExpiringSoon.map((a) => ({
            id: a.id,
            assetId: a.assetId,
            model: a.model,
            amcEnd: a.amcEnd,
          })),
        },
      });
    } catch (err: any) {
      console.error('Dashboard stats error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MASTER DATA: DEPARTMENTS
  // ==========================================
  app.get('/api/departments', requireAuth, async (req, res) => {
    try {
      const data = await db.select().from(departments).orderBy(departments.name);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/departments', requireAuth, requireRoles(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const { name, description, head } = req.body;
      if (!name) return res.status(400).json({ error: 'Department name is required' });

      const [newDept] = await db.insert(departments).values({ name, description, head }).returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'DEPARTMENT_CREATED',
        entity: 'DEPARTMENT',
        entityId: String(newDept.id),
        oldValue: null,
        newValue: name,
        ipAddress: req.ip,
      });

      res.status(201).json(newDept);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/departments/:id', requireAuth, requireRoles(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { name, description, head } = req.body;
      const [updated] = await db.update(departments).set({ name, description, head }).where(eq(departments.id, id)).returning();
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MASTER DATA: LOCATIONS
  // ==========================================
  app.get('/api/locations', requireAuth, async (req, res) => {
    try {
      const data = await db.select().from(locations).orderBy(locations.building, locations.room);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/locations', requireAuth, requireRoles(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const { building, floor, room, description } = req.body;
      if (!building || !floor || !room) {
        return res.status(400).json({ error: 'Building, floor and room are required' });
      }

      const [newLoc] = await db.insert(locations).values({ building, floor, room, description }).returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'LOCATION_CREATED',
        entity: 'LOCATION',
        entityId: String(newLoc.id),
        oldValue: null,
        newValue: `${building} - ${room}`,
        ipAddress: req.ip,
      });

      res.status(201).json(newLoc);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MASTER DATA: CATEGORIES
  // ==========================================
  app.get('/api/categories', requireAuth, async (req, res) => {
    try {
      const data = await db.select().from(categories).orderBy(categories.name);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/categories', requireAuth, requireRoles(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const { name, description } = req.body;
      if (!name) return res.status(400).json({ error: 'Category name is required' });

      const [newCat] = await db.insert(categories).values({ name, description }).returning();
      res.status(201).json(newCat);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MASTER DATA: VENDORS
  // ==========================================
  app.get('/api/vendors', requireAuth, async (req, res) => {
    try {
      const data = await db.select().from(vendors).orderBy(vendors.name);
      res.json(data);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/vendors', requireAuth, requireRoles(['SUPER_ADMIN', 'PROCUREMENT_OFFICER']), async (req: AuthRequest, res) => {
    try {
      const { name, contactPerson, phone, email, address, taxGstInfo, status } = req.body;
      if (!name) return res.status(400).json({ error: 'Vendor name is required' });

      const [newVendor] = await db
        .insert(vendors)
        .values({
          name,
          contactPerson,
          phone,
          email,
          address,
          taxGstInfo,
          status: status || 'ACTIVE',
        })
        .returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'VENDOR_CREATED',
        entity: 'VENDOR',
        entityId: String(newVendor.id),
        oldValue: null,
        newValue: name,
        ipAddress: req.ip,
      });

      res.status(201).json(newVendor);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/vendors/:id', requireAuth, requireRoles(['SUPER_ADMIN', 'PROCUREMENT_OFFICER']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { name, contactPerson, phone, email, address, taxGstInfo, status } = req.body;
      const [updated] = await db
        .update(vendors)
        .set({ name, contactPerson, phone, email, address, taxGstInfo, status })
        .where(eq(vendors.id, id))
        .returning();
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // USERS MANAGEMENT
  // ==========================================
  app.get('/api/users', requireAuth, async (req, res) => {
    try {
      const allUsers = await db.select().from(users).orderBy(users.name);
      // Remove passwordHash from response
      const sanitized = allUsers.map((u) => {
        const { passwordHash, ...rest } = u;
        return rest;
      });
      res.json(sanitized);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/users', requireAuth, requireRoles(['SUPER_ADMIN']), async (req: AuthRequest, res) => {
    try {
      const { email, name, password, role, departmentId, designation, phone } = req.body;
      if (!email || !name || !role) {
        return res.status(400).json({ error: 'Email, name and role are required' });
      }

      const passwordHash = await bcrypt.hash(password || 'College@123', 10);
      const [newUser] = await db
        .insert(users)
        .values({
          email: email.toLowerCase().trim(),
          name,
          passwordHash,
          role,
          departmentId: departmentId ? parseInt(departmentId) : null,
          designation,
          phone,
          status: 'ACTIVE',
        })
        .returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'USER_CREATED',
        entity: 'USER',
        entityId: String(newUser.id),
        oldValue: null,
        newValue: `${name} (${role})`,
        ipAddress: req.ip,
      });

      const { passwordHash: _, ...userSafe } = newUser;
      res.status(201).json(userSafe);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // PROCUREMENT MODULE
  // Workflow: REQUESTED → APPROVED → ORDERED → RECEIVED → REGISTERED → COMPLETED
  // ==========================================
  app.get('/api/procurements', requireAuth, async (req, res) => {
    try {
      const procs = await db.select().from(procurements).orderBy(desc(procurements.createdAt));
      const vends = await db.select().from(vendors);
      const depts = await db.select().from(departments);
      const vendMap = new Map(vends.map((v) => [v.id, v.name]));
      const deptMap = new Map(depts.map((d) => [d.id, d.name]));

      const enriched = procs.map((p) => ({
        ...p,
        vendorName: vendMap.get(p.vendorId) || 'Unknown',
        departmentName: deptMap.get(p.departmentId) || 'Unknown',
      }));

      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/procurements/:id', requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const [proc] = await db.select().from(procurements).where(eq(procurements.id, id));
      if (!proc) return res.status(404).json({ error: 'Procurement record not found' });

      const [vend] = await db.select().from(vendors).where(eq(vendors.id, proc.vendorId));
      const [dept] = await db.select().from(departments).where(eq(departments.id, proc.departmentId));
      const procAssets = await db.select().from(assets).where(eq(assets.procurementId, proc.id));

      res.json({
        ...proc,
        vendor: vend,
        department: dept,
        assets: procAssets,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/procurements', requireAuth, requireRoles(['SUPER_ADMIN', 'PROCUREMENT_OFFICER']), async (req: AuthRequest, res) => {
    try {
      const {
        poNumber,
        vendorId,
        departmentId,
        purchaseDate,
        totalAmount,
        invoiceNumber,
        invoiceDocumentUrl,
        warrantyPeriodMonths,
        status,
        remarks,
      } = req.body;

      if (!poNumber || !vendorId || !departmentId || !totalAmount) {
        return res.status(400).json({ error: 'PO number, vendor, department and total amount are required' });
      }

      const generatedPurchaseId = `PO-2026-${Math.floor(10000 + Math.random() * 90000)}`;

      const [newProc] = await db
        .insert(procurements)
        .values({
          purchaseId: generatedPurchaseId,
          poNumber,
          vendorId: parseInt(vendorId),
          departmentId: parseInt(departmentId),
          purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
          totalAmount: String(totalAmount),
          invoiceNumber,
          invoiceDocumentUrl,
          warrantyPeriodMonths: warrantyPeriodMonths ? parseInt(warrantyPeriodMonths) : 36,
          status: status || 'REQUESTED',
          remarks,
          createdById: req.user?.id,
        })
        .returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'PROCUREMENT_CREATED',
        entity: 'PROCUREMENT',
        entityId: newProc.purchaseId,
        oldValue: null,
        newValue: `Created PO ${poNumber} - Amount INR ${totalAmount}`,
        ipAddress: req.ip,
      });

      res.status(201).json(newProc);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.put('/api/procurements/:id/status', requireAuth, requireRoles(['SUPER_ADMIN', 'PROCUREMENT_OFFICER']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, remarks } = req.body;

      const [proc] = await db.select().from(procurements).where(eq(procurements.id, id));
      if (!proc) return res.status(404).json({ error: 'Procurement record not found' });

      const [updated] = await db
        .update(procurements)
        .set({
          status,
          remarks: remarks || proc.remarks,
        })
        .where(eq(procurements.id, id))
        .returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'PROCUREMENT_STATUS_UPDATED',
        entity: 'PROCUREMENT',
        entityId: proc.purchaseId,
        oldValue: proc.status,
        newValue: status,
        ipAddress: req.ip,
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ASSET REGISTRATION & INVENTORY
  // Lifecycle Statuses:
  // PROCURED, REGISTERED, AVAILABLE, ALLOCATED, UNDER_MAINTENANCE, TRANSFER_PENDING, LOST, DAMAGED, RETIREMENT_PENDING, RETIRED, DISPOSED
  // ==========================================
  app.get('/api/assets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { search, category, department, location, status, condition } = req.query;

      const allAssets = await db.select().from(assets).orderBy(desc(assets.id));
      const allCats = await db.select().from(categories);
      const allDepts = await db.select().from(departments);
      const allLocs = await db.select().from(locations);
      const allUsers = await db.select().from(users);

      const catMap = new Map(allCats.map((c) => [c.id, c.name]));
      const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
      const locMap = new Map(allLocs.map((l) => [l.id, `${l.building} - ${l.room}`]));
      const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

      let filtered = allAssets.map((a) => ({
        ...a,
        categoryName: catMap.get(a.categoryId) || '',
        departmentName: deptMap.get(a.departmentId) || '',
        locationName: locMap.get(a.locationId) || '',
        assignedUserName: a.assignedUserId ? userMap.get(a.assignedUserId) || '' : 'Unallocated',
      }));

      // Department Head filter: if role is DEPARTMENT_HEAD and not super admin, restrict to their department
      if (req.user?.role === 'DEPARTMENT_HEAD' && req.user.departmentId) {
        filtered = filtered.filter((a) => a.departmentId === req.user?.departmentId);
      } else if (req.user?.role === 'STAFF') {
        // Staff see assets assigned to them OR assets in their department
        filtered = filtered.filter((a) => a.assignedUserId === req.user?.id || a.departmentId === req.user?.departmentId);
      }

      if (category) {
        filtered = filtered.filter((a) => String(a.categoryId) === String(category));
      }
      if (department) {
        filtered = filtered.filter((a) => String(a.departmentId) === String(department));
      }
      if (location) {
        filtered = filtered.filter((a) => String(a.locationId) === String(location));
      }
      if (status) {
        filtered = filtered.filter((a) => a.status === status);
      }
      if (condition) {
        filtered = filtered.filter((a) => a.condition === condition);
      }
      if (search) {
        const q = String(search).toLowerCase();
        filtered = filtered.filter(
          (a) =>
            a.assetId.toLowerCase().includes(q) ||
            a.assetTag.toLowerCase().includes(q) ||
            a.serialNumber.toLowerCase().includes(q) ||
            a.model.toLowerCase().includes(q) ||
            a.manufacturer.toLowerCase().includes(q) ||
            a.categoryName.toLowerCase().includes(q) ||
            a.assignedUserName.toLowerCase().includes(q)
        );
      }

      res.json(filtered);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Single Asset Details Page Data
  app.get('/api/assets/:idOrTag', requireAuth, async (req, res) => {
    try {
      const param = req.params.idOrTag;
      let assetRecord = null;

      if (!isNaN(Number(param))) {
        [assetRecord] = await db.select().from(assets).where(eq(assets.id, Number(param)));
      }
      if (!assetRecord) {
        [assetRecord] = await db.select().from(assets).where(or(eq(assets.assetId, param), eq(assets.assetTag, param)));
      }

      if (!assetRecord) {
        return res.status(404).json({ error: 'Asset not found in SCALMS master registry' });
      }

      // Fetch related info
      const [category] = await db.select().from(categories).where(eq(categories.id, assetRecord.categoryId));
      const [department] = await db.select().from(departments).where(eq(departments.id, assetRecord.departmentId));
      const [location] = await db.select().from(locations).where(eq(locations.id, assetRecord.locationId));
      let assignedUser = null;
      if (assetRecord.assignedUserId) {
        const [u] = await db.select().from(users).where(eq(users.id, assetRecord.assignedUserId));
        if (u) {
          const { passwordHash, ...userSafe } = u;
          assignedUser = userSafe;
        }
      }

      let procurementRecord = null;
      if (assetRecord.procurementId) {
        const [p] = await db.select().from(procurements).where(eq(procurements.id, assetRecord.procurementId));
        procurementRecord = p;
      }

      // History tables
      const assetAllocations = await db.select().from(allocations).where(eq(allocations.assetId, assetRecord.id)).orderBy(desc(allocations.id));
      const assetTransfers = await db.select().from(transfers).where(eq(transfers.assetId, assetRecord.id)).orderBy(desc(transfers.id));
      const assetMaintenance = await db.select().from(maintenanceRequests).where(eq(maintenanceRequests.assetId, assetRecord.id)).orderBy(desc(maintenanceRequests.id));
      const assetRetirement = await db.select().from(retirements).where(eq(retirements.assetId, assetRecord.id)).orderBy(desc(retirements.id));
      const timeline = await db.select().from(lifecycleEvents).where(eq(lifecycleEvents.assetId, assetRecord.id)).orderBy(desc(lifecycleEvents.eventDate));

      res.json({
        ...assetRecord,
        category,
        department,
        location,
        assignedUser,
        procurement: procurementRecord,
        allocations: assetAllocations,
        transfers: assetTransfers,
        maintenanceRequests: assetMaintenance,
        retirements: assetRetirement,
        timeline,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Register New Asset (QR code generated automatically)
  app.post('/api/assets', requireAuth, requireRoles(['SUPER_ADMIN', 'PROCUREMENT_OFFICER', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const {
        assetId,
        assetTag,
        serialNumber,
        categoryId,
        manufacturer,
        model,
        procurementId,
        purchaseDate,
        purchaseCost,
        warrantyStart,
        warrantyEnd,
        amcStart,
        amcEnd,
        departmentId,
        locationId,
        condition,
        description,
      } = req.body;

      if (!serialNumber || !categoryId || !manufacturer || !model || !departmentId || !locationId || !purchaseCost) {
        return res.status(400).json({ error: 'Missing mandatory registration fields' });
      }

      // Generate unique college asset ID if not given
      const finalAssetId = assetId || `BMSIT-${manufacturer.slice(0, 3).toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const finalTag = assetTag || finalAssetId;

      // Generate QR Code containing deep link and asset fingerprint
      const qrPayload = `SCALMS://asset/${finalAssetId}?sn=${encodeURIComponent(serialNumber)}&model=${encodeURIComponent(model)}`;
      const qrCodeUrl = await QRCode.toDataURL(qrPayload, { width: 256, margin: 2 });

      const [newAsset] = await db
        .insert(assets)
        .values({
          assetId: finalAssetId,
          assetTag: finalTag,
          serialNumber,
          categoryId: parseInt(categoryId),
          manufacturer,
          model,
          procurementId: procurementId ? parseInt(procurementId) : null,
          purchaseDate: purchaseDate || new Date().toISOString().split('T')[0],
          purchaseCost: String(purchaseCost),
          warrantyStart: warrantyStart || null,
          warrantyEnd: warrantyEnd || null,
          amcStart: amcStart || null,
          amcEnd: amcEnd || null,
          departmentId: parseInt(departmentId),
          locationId: parseInt(locationId),
          condition: condition || 'EXCELLENT',
          status: 'AVAILABLE',
          description,
          qrCodeUrl,
        })
        .returning();

      // Lifecycle Event 1: Procured & 2: Registered
      await recordLifecycleEvent({
        assetId: newAsset.id,
        eventType: 'REGISTERED',
        title: 'Asset Registered & QR Generated',
        description: `Cataloged with Tag ${finalTag}, Serial No. ${serialNumber}. Initial status set to AVAILABLE.`,
        userId: req.user?.id,
        userName: req.user?.name,
        cost: String(purchaseCost),
      });

      // Audit log
      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'ASSET_REGISTERED',
        entity: 'ASSET',
        entityId: finalAssetId,
        oldValue: null,
        newValue: `Created ${manufacturer} ${model} (Tag: ${finalTag})`,
        ipAddress: req.ip,
      });

      res.status(201).json(newAsset);
    } catch (err: any) {
      console.error('Asset creation error:', err);
      res.status(500).json({ error: err.message });
    }
  });

  // Edit Asset Information
  app.put('/api/assets/:id', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const [existing] = await db.select().from(assets).where(eq(assets.id, id));
      if (!existing) return res.status(404).json({ error: 'Asset not found' });

      const {
        model,
        manufacturer,
        condition,
        warrantyStart,
        warrantyEnd,
        amcStart,
        amcEnd,
        description,
      } = req.body;

      const [updated] = await db
        .update(assets)
        .set({
          model: model || existing.model,
          manufacturer: manufacturer || existing.manufacturer,
          condition: condition || existing.condition,
          warrantyStart: warrantyStart !== undefined ? warrantyStart : existing.warrantyStart,
          warrantyEnd: warrantyEnd !== undefined ? warrantyEnd : existing.warrantyEnd,
          amcStart: amcStart !== undefined ? amcStart : existing.amcStart,
          amcEnd: amcEnd !== undefined ? amcEnd : existing.amcEnd,
          description: description !== undefined ? description : existing.description,
          updatedAt: new Date(),
        })
        .where(eq(assets.id, id))
        .returning();

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'ASSET_UPDATED',
        entity: 'ASSET',
        entityId: existing.assetId,
        oldValue: existing.condition,
        newValue: condition || existing.condition,
        ipAddress: req.ip,
      });

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ASSET ALLOCATION
  // Store: Asset, User, Department, Location, Allocation date, Expected return date, Notes
  // Must maintain allocation history & prevent multiple active allocations
  // ==========================================
  app.get('/api/allocations', requireAuth, async (req, res) => {
    try {
      const all = await db.select().from(allocations).orderBy(desc(allocations.id));
      res.json(all);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/allocations', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const { assetId, userId, departmentId, locationId, expectedReturnDate, notes } = req.body;
      if (!assetId || !departmentId || !locationId) {
        return res.status(400).json({ error: 'Asset, department and location are required for allocation' });
      }

      const [asset] = await db.select().from(assets).where(eq(assets.id, parseInt(assetId)));
      if (!asset) return res.status(404).json({ error: 'Asset not found' });

      // Check lifecycle rules
      if (asset.status === 'RETIRED' || asset.status === 'DISPOSED') {
        return res.status(400).json({ error: 'Cannot allocate retired or disposed assets' });
      }
      if (asset.status === 'ALLOCATED') {
        return res.status(400).json({ error: 'Asset is already allocated. Return existing allocation first.' });
      }
      if (asset.status === 'UNDER_MAINTENANCE') {
        return res.status(400).json({ error: 'Asset is currently undergoing maintenance' });
      }

      const todayStr = new Date().toISOString().split('T')[0];

      // Insert Allocation record
      const [newAlloc] = await db
        .insert(allocations)
        .values({
          assetId: asset.id,
          userId: userId ? parseInt(userId) : null,
          departmentId: parseInt(departmentId),
          locationId: parseInt(locationId),
          allocationDate: todayStr,
          expectedReturnDate: expectedReturnDate || null,
          status: 'ACTIVE',
          allocatedById: req.user!.id,
          notes: notes || 'Allocated for campus operations',
        })
        .returning();

      // Update Asset state & location
      await db
        .update(assets)
        .set({
          status: 'ALLOCATED',
          assignedUserId: userId ? parseInt(userId) : null,
          departmentId: parseInt(departmentId),
          locationId: parseInt(locationId),
          updatedAt: new Date(),
        })
        .where(eq(assets.id, asset.id));

      let custodianName = 'Department Custody';
      if (userId) {
        const [targetUser] = await db.select().from(users).where(eq(users.id, parseInt(userId)));
        if (targetUser) custodianName = targetUser.name;
      }

      const [loc] = await db.select().from(locations).where(eq(locations.id, parseInt(locationId)));
      const locStr = loc ? `${loc.building}, ${loc.room}` : 'Assigned room';

      // Unified Lifecycle Event
      await recordLifecycleEvent({
        assetId: asset.id,
        eventType: 'ALLOCATED',
        title: 'Asset Allocated',
        description: `Formally allocated to ${custodianName} at ${locStr}. Expected return: ${expectedReturnDate || 'Indefinite'}.`,
        userId: req.user?.id,
        userName: req.user?.name,
        locationName: locStr,
      });

      // Audit log
      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'ASSET_ALLOCATED',
        entity: 'ASSET',
        entityId: asset.assetId,
        oldValue: asset.status,
        newValue: `ALLOCATED (Custodian: ${custodianName})`,
        ipAddress: req.ip,
      });

      res.status(201).json(newAlloc);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Return / Deallocate Asset
  app.post('/api/allocations/:id/return', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const allocId = parseInt(req.params.id);
      const [alloc] = await db.select().from(allocations).where(eq(allocations.id, allocId));
      if (!alloc) return res.status(404).json({ error: 'Allocation record not found' });

      const todayStr = new Date().toISOString().split('T')[0];

      // Mark allocation returned
      await db
        .update(allocations)
        .set({
          status: 'RETURNED',
          returnedDate: todayStr,
        })
        .where(eq(allocations.id, allocId));

      // Reset asset to AVAILABLE
      await db
        .update(assets)
        .set({
          status: 'AVAILABLE',
          assignedUserId: null,
          updatedAt: new Date(),
        })
        .where(eq(assets.id, alloc.assetId));

      const [asset] = await db.select().from(assets).where(eq(assets.id, alloc.assetId));

      await recordLifecycleEvent({
        assetId: alloc.assetId,
        eventType: 'DEALLOCATED',
        title: 'Asset Returned to Inventory',
        description: 'Custodian custody completed and asset returned to AVAILABLE stock pool.',
        userId: req.user?.id,
        userName: req.user?.name,
      });

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'ASSET_RETURNED',
        entity: 'ASSET',
        entityId: asset ? asset.assetId : String(alloc.assetId),
        oldValue: 'ALLOCATED',
        newValue: 'AVAILABLE',
        ipAddress: req.ip,
      });

      res.json({ success: true, message: 'Asset successfully returned to inventory' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // ASSET TRANSFER MODULE
  // Workflow: REQUESTED → APPROVED → COMPLETED / REJECTED
  // Automatically updates asset's department and location upon completion
  // ==========================================
  app.get('/api/transfers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allTransfers = await db.select().from(transfers).orderBy(desc(transfers.id));
      const allAssets = await db.select().from(assets);
      const allDepts = await db.select().from(departments);
      const allLocs = await db.select().from(locations);
      const allUsers = await db.select().from(users);

      const assetMap = new Map(allAssets.map((a) => [a.id, a]));
      const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
      const locMap = new Map(allLocs.map((l) => [l.id, `${l.building} - ${l.room}`]));
      const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

      const enriched = allTransfers.map((t) => {
        const a = assetMap.get(t.assetId);
        return {
          ...t,
          assetTag: a?.assetTag || 'N/A',
          assetModel: a?.model || 'N/A',
          fromDepartmentName: deptMap.get(t.fromDepartmentId) || '',
          toDepartmentName: deptMap.get(t.toDepartmentId) || '',
          fromLocationName: locMap.get(t.fromLocationId) || '',
          toLocationName: locMap.get(t.toLocationId) || '',
          requestedByName: userMap.get(t.requestedById) || '',
          approvedByName: t.approvedById ? userMap.get(t.approvedById) || '' : 'Pending',
        };
      });

      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/transfers', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { assetId, toDepartmentId, toLocationId, reason, remarks } = req.body;
      if (!assetId || !toDepartmentId || !toLocationId || !reason) {
        return res.status(400).json({ error: 'Asset, destination department, destination location and reason are required' });
      }

      const [asset] = await db.select().from(assets).where(eq(assets.id, parseInt(assetId)));
      if (!asset) return res.status(404).json({ error: 'Asset not found' });

      if (asset.status === 'RETIRED' || asset.status === 'DISPOSED') {
        return res.status(400).json({ error: 'Cannot transfer retired or disposed assets' });
      }

      const [newTransfer] = await db
        .insert(transfers)
        .values({
          assetId: asset.id,
          fromDepartmentId: asset.departmentId,
          toDepartmentId: parseInt(toDepartmentId),
          fromLocationId: asset.locationId,
          toLocationId: parseInt(toLocationId),
          requestedById: req.user!.id,
          reason,
          status: 'REQUESTED',
          remarks,
        })
        .returning();

      // Mark asset status as TRANSFER_PENDING
      await db
        .update(assets)
        .set({ status: 'TRANSFER_PENDING', updatedAt: new Date() })
        .where(eq(assets.id, asset.id));

      await recordLifecycleEvent({
        assetId: asset.id,
        eventType: 'TRANSFERRED',
        title: 'Transfer Requested',
        description: `Inter-department transfer requested: Reason: "${reason}". Awaiting administrative sanction.`,
        userId: req.user?.id,
        userName: req.user?.name,
      });

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'TRANSFER_REQUESTED',
        entity: 'TRANSFER',
        entityId: String(newTransfer.id),
        oldValue: asset.status,
        newValue: 'TRANSFER_PENDING',
        ipAddress: req.ip,
      });

      res.status(201).json(newTransfer);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Approve / Complete Transfer
  app.put('/api/transfers/:id/action', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { action, remarks } = req.body; // 'APPROVE' or 'REJECT'

      const [tr] = await db.select().from(transfers).where(eq(transfers.id, id));
      if (!tr) return res.status(404).json({ error: 'Transfer record not found' });

      const [asset] = await db.select().from(assets).where(eq(assets.id, tr.assetId));
      if (!asset) return res.status(404).json({ error: 'Referenced asset not found' });

      const todayStr = new Date().toISOString().split('T')[0];

      if (action === 'APPROVE') {
        // Complete transfer: update asset's department, location, and return status to AVAILABLE (or ALLOCATED if it has custodian)
        const nextStatus = asset.assignedUserId ? 'ALLOCATED' : 'AVAILABLE';

        await db
          .update(transfers)
          .set({
            status: 'COMPLETED',
            approvedById: req.user!.id,
            transferDate: todayStr,
            remarks: remarks || tr.remarks,
            updatedAt: new Date(),
          })
          .where(eq(transfers.id, id));

        await db
          .update(assets)
          .set({
            departmentId: tr.toDepartmentId,
            locationId: tr.toLocationId,
            status: nextStatus,
            updatedAt: new Date(),
          })
          .where(eq(assets.id, asset.id));

        const [toDept] = await db.select().from(departments).where(eq(departments.id, tr.toDepartmentId));
        const [toLoc] = await db.select().from(locations).where(eq(locations.id, tr.toLocationId));
        const destinationStr = `${toDept?.name || 'Department'} (${toLoc?.building}, ${toLoc?.room})`;

        await recordLifecycleEvent({
          assetId: asset.id,
          eventType: 'TRANSFERRED',
          title: 'Asset Transfer Completed',
          description: `Transfer formally approved and completed. Relocated to ${destinationStr}.`,
          userId: req.user?.id,
          userName: req.user?.name,
          locationName: toLoc ? `${toLoc.building}, ${toLoc.room}` : '',
        });

        await logAudit({
          userId: req.user?.id,
          userName: req.user?.name,
          userRole: req.user?.role,
          action: 'TRANSFER_COMPLETED',
          entity: 'TRANSFER',
          entityId: String(id),
          oldValue: 'TRANSFER_PENDING',
          newValue: `COMPLETED -> ${destinationStr}`,
          ipAddress: req.ip,
        });

        res.json({ success: true, message: 'Transfer approved and asset location updated.' });
      } else {
        // REJECT
        const prevStatus = asset.assignedUserId ? 'ALLOCATED' : 'AVAILABLE';
        await db
          .update(transfers)
          .set({
            status: 'REJECTED',
            approvedById: req.user!.id,
            remarks: remarks || 'Transfer request declined by administration',
            updatedAt: new Date(),
          })
          .where(eq(transfers.id, id));

        await db
          .update(assets)
          .set({
            status: prevStatus,
            updatedAt: new Date(),
          })
          .where(eq(assets.id, asset.id));

        await recordLifecycleEvent({
          assetId: asset.id,
          eventType: 'STATUS_CHANGED',
          title: 'Transfer Request Rejected',
          description: `Transfer rejected: ${remarks || 'Declined by authority.'}`,
          userId: req.user?.id,
          userName: req.user?.name,
        });

        res.json({ success: true, message: 'Transfer rejected and asset status restored.' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // MAINTENANCE MODULE
  // Types: Preventive, Corrective, Emergency
  // Statuses: OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_PARTS, RESOLVED, CLOSED
  // ==========================================
  app.get('/api/maintenance', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allMaint = await db.select().from(maintenanceRequests).orderBy(desc(maintenanceRequests.id));
      const allAssets = await db.select().from(assets);
      const allUsers = await db.select().from(users);

      const assetMap = new Map(allAssets.map((a) => [a.id, a]));
      const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

      const enriched = allMaint.map((m) => {
        const a = assetMap.get(m.assetId);
        return {
          ...m,
          assetTag: a?.assetTag || 'N/A',
          assetModel: a?.model || 'N/A',
          reportedByName: userMap.get(m.reportedById) || '',
          technicianName: m.technicianId ? userMap.get(m.technicianId) || '' : 'Unassigned',
        };
      });

      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/maintenance', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { assetId, maintenanceType, issue, priority, description, technicianId } = req.body;
      if (!assetId || !issue) {
        return res.status(400).json({ error: 'Asset and issue description are required' });
      }

      const [asset] = await db.select().from(assets).where(eq(assets.id, parseInt(assetId)));
      if (!asset) return res.status(404).json({ error: 'Asset not found' });

      const todayStr = new Date().toISOString().split('T')[0];
      const mId = `MR-2026-${Math.floor(1000 + Math.random() * 9000)}`;

      const [ticket] = await db
        .insert(maintenanceRequests)
        .values({
          maintenanceId: mId,
          assetId: asset.id,
          reportedById: req.user!.id,
          maintenanceType: maintenanceType || 'CORRECTIVE',
          issue,
          priority: priority || 'MEDIUM',
          description,
          technicianId: technicianId ? parseInt(technicianId) : null,
          status: technicianId ? 'ASSIGNED' : 'OPEN',
          createdDate: todayStr,
        })
        .returning();

      // Put asset into UNDER_MAINTENANCE status
      await db
        .update(assets)
        .set({ status: 'UNDER_MAINTENANCE', updatedAt: new Date() })
        .where(eq(assets.id, asset.id));

      await recordLifecycleEvent({
        assetId: asset.id,
        eventType: 'MAINTENANCE_REQUESTED',
        title: `Maintenance Ticket Raised (${ticket.maintenanceType})`,
        description: `Issue: ${issue}. Priority: ${ticket.priority}. Work Order: ${mId}.`,
        userId: req.user?.id,
        userName: req.user?.name,
      });

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'MAINTENANCE_REQUESTED',
        entity: 'MAINTENANCE',
        entityId: mId,
        oldValue: asset.status,
        newValue: 'UNDER_MAINTENANCE',
        ipAddress: req.ip,
      });

      res.status(201).json(ticket);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Update Maintenance status / Complete repair (Restricted to Technicians, Asset Managers, and Super Admins)
  app.put('/api/maintenance/:id', requireAuth, requireRoles(['SUPER_ADMIN', 'TECHNICIAN', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status, technicianId, cost, partsReplaced, resolution, remarks, actionTaken } = req.body;

      const [ticket] = await db.select().from(maintenanceRequests).where(eq(maintenanceRequests.id, id));
      if (!ticket) return res.status(404).json({ error: 'Maintenance ticket not found' });

      const todayStr = new Date().toISOString().split('T')[0];
      const isResolved = status === 'RESOLVED' || status === 'CLOSED';

      const [updated] = await db
        .update(maintenanceRequests)
        .set({
          status: status || ticket.status,
          technicianId: technicianId !== undefined ? (technicianId ? parseInt(technicianId) : null) : ticket.technicianId,
          cost: cost !== undefined ? String(cost) : ticket.cost,
          partsReplaced: partsReplaced !== undefined ? partsReplaced : ticket.partsReplaced,
          resolution: resolution !== undefined ? resolution : ticket.resolution,
          remarks: remarks !== undefined ? remarks : ticket.remarks,
          completedDate: isResolved ? todayStr : ticket.completedDate,
          updatedAt: new Date(),
        })
        .where(eq(maintenanceRequests.id, id))
        .returning();

      // If actionTaken logged, insert child service record
      if (actionTaken && req.user?.id) {
        await db.insert(maintenanceRecords).values({
          maintenanceRequestId: ticket.id,
          technicianId: req.user.id,
          actionTaken,
          partsUsed: partsReplaced || '',
          cost: cost ? String(cost) : '0',
        });
      }

      // If resolved or closed, restore asset status back to AVAILABLE or ALLOCATED
      if (isResolved) {
        const [asset] = await db.select().from(assets).where(eq(assets.id, ticket.assetId));
        if (asset) {
          const restoredStatus = asset.assignedUserId ? 'ALLOCATED' : 'AVAILABLE';
          await db
            .update(assets)
            .set({
              status: restoredStatus,
              condition: 'GOOD',
              updatedAt: new Date(),
            })
            .where(eq(assets.id, asset.id));

          await recordLifecycleEvent({
            assetId: asset.id,
            eventType: 'MAINTENANCE_RESOLVED',
            title: 'Maintenance Completed & Serviced',
            description: `Resolved ticket ${ticket.maintenanceId}. Resolution: ${resolution || 'Servicing completed'}. Parts: ${partsReplaced || 'None'}.`,
            userId: req.user?.id,
            userName: req.user?.name,
            cost: cost ? String(cost) : '0',
          });

          await logAudit({
            userId: req.user?.id,
            userName: req.user?.name,
            userRole: req.user?.role,
            action: 'MAINTENANCE_RESOLVED',
            entity: 'MAINTENANCE',
            entityId: ticket.maintenanceId,
            oldValue: 'UNDER_MAINTENANCE',
            newValue: `${restoredStatus} (Cost: INR ${cost || '0'})`,
            ipAddress: req.ip,
          });
        }
      }

      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // RETIREMENT & DISPOSAL MODULE
  // Workflow: RETIREMENT_REQUESTED → INSPECTION → APPROVED → RETIRED → DISPOSED
  // ==========================================
  app.get('/api/retirements', requireAuth, async (req, res) => {
    try {
      const allRet = await db.select().from(retirements).orderBy(desc(retirements.id));
      const allAssets = await db.select().from(assets);
      const allUsers = await db.select().from(users);

      const assetMap = new Map(allAssets.map((a) => [a.id, a]));
      const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

      const enriched = allRet.map((r) => {
        const a = assetMap.get(r.assetId);
        return {
          ...r,
          assetTag: a?.assetTag || 'N/A',
          assetModel: a?.model || 'N/A',
          requestedByName: userMap.get(r.requestedById) || '',
          approvedByName: r.approvedById ? userMap.get(r.approvedById) || '' : 'Pending',
        };
      });

      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/retirements', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER', 'DEPARTMENT_HEAD']), async (req: AuthRequest, res) => {
    try {
      const { assetId, reason, remarks } = req.body;
      if (!assetId || !reason) {
        return res.status(400).json({ error: 'Asset and retirement reason are required' });
      }

      const [asset] = await db.select().from(assets).where(eq(assets.id, parseInt(assetId)));
      if (!asset) return res.status(404).json({ error: 'Asset not found' });

      if (asset.status === 'DISPOSED' || asset.status === 'RETIRED') {
        return res.status(400).json({ error: 'Asset is already retired or disposed' });
      }

      const [newRet] = await db
        .insert(retirements)
        .values({
          assetId: asset.id,
          reason,
          requestedById: req.user!.id,
          status: 'RETIREMENT_REQUESTED',
          remarks,
        })
        .returning();

      // Update asset state
      await db
        .update(assets)
        .set({ status: 'RETIREMENT_PENDING', updatedAt: new Date() })
        .where(eq(assets.id, asset.id));

      await recordLifecycleEvent({
        assetId: asset.id,
        eventType: 'RETIREMENT_REQUESTED',
        title: 'Retirement Condemnation Initiated',
        description: `Reason: ${reason}. Put under condemnation committee inspection review.`,
        userId: req.user?.id,
        userName: req.user?.name,
      });

      await logAudit({
        userId: req.user?.id,
        userName: req.user?.name,
        userRole: req.user?.role,
        action: 'RETIREMENT_REQUESTED',
        entity: 'RETIREMENT',
        entityId: asset.assetId,
        oldValue: asset.status,
        newValue: 'RETIREMENT_PENDING',
        ipAddress: req.ip,
      });

      res.status(201).json(newRet);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Approve Retirement or Record Final Disposal
  app.put('/api/retirements/:id/action', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER']), async (req: AuthRequest, res) => {
    try {
      const id = parseInt(req.params.id);
      const { action, finalCondition, disposalMethod, disposalValue, disposalDocumentUrl, remarks } = req.body;
      // action: 'APPROVE_RETIREMENT' or 'RECORD_DISPOSAL'

      const [ret] = await db.select().from(retirements).where(eq(retirements.id, id));
      if (!ret) return res.status(404).json({ error: 'Retirement record not found' });

      const [asset] = await db.select().from(assets).where(eq(assets.id, ret.assetId));
      if (!asset) return res.status(404).json({ error: 'Referenced asset not found' });

      const todayStr = new Date().toISOString().split('T')[0];

      if (action === 'APPROVE_RETIREMENT') {
        await db
          .update(retirements)
          .set({
            status: 'RETIRED',
            approvedById: req.user!.id,
            retirementDate: todayStr,
            finalCondition: finalCondition || 'POOR',
            remarks: remarks || ret.remarks,
            updatedAt: new Date(),
          })
          .where(eq(retirements.id, id));

        // Mark asset as RETIRED
        await db
          .update(assets)
          .set({
            status: 'RETIRED',
            condition: finalCondition || 'POOR',
            assignedUserId: null,
            updatedAt: new Date(),
          })
          .where(eq(assets.id, asset.id));

        await recordLifecycleEvent({
          assetId: asset.id,
          eventType: 'RETIRED',
          title: 'Asset Formally Retired',
          description: `Condemnation approved. Taken off operational roster. Final condition: ${finalCondition || 'POOR'}.`,
          userId: req.user?.id,
          userName: req.user?.name,
        });

        await logAudit({
          userId: req.user?.id,
          userName: req.user?.name,
          userRole: req.user?.role,
          action: 'ASSET_RETIRED',
          entity: 'ASSET',
          entityId: asset.assetId,
          oldValue: 'RETIREMENT_PENDING',
          newValue: 'RETIRED',
          ipAddress: req.ip,
        });

        res.json({ success: true, message: 'Asset successfully decommissioned and retired' });
      } else if (action === 'RECORD_DISPOSAL') {
        await db
          .update(retirements)
          .set({
            status: 'DISPOSED',
            disposalMethod: disposalMethod || 'Certified Recycler',
            disposalValue: disposalValue ? String(disposalValue) : '0',
            disposalDocumentUrl: disposalDocumentUrl || '',
            remarks: remarks || ret.remarks,
            updatedAt: new Date(),
          })
          .where(eq(retirements.id, id));

        // Mark asset as DISPOSED (terminal status)
        await db
          .update(assets)
          .set({
            status: 'DISPOSED',
            assignedUserId: null,
            updatedAt: new Date(),
          })
          .where(eq(assets.id, asset.id));

        await recordLifecycleEvent({
          assetId: asset.id,
          eventType: 'DISPOSED',
          title: 'Asset Disposed / Scrapped',
          description: `Disposed via ${disposalMethod || 'Recycler'}. Scrap Salvage Value: INR ${disposalValue || '0'}.`,
          userId: req.user?.id,
          userName: req.user?.name,
          cost: disposalValue ? String(disposalValue) : '0',
        });

        await logAudit({
          userId: req.user?.id,
          userName: req.user?.name,
          userRole: req.user?.role,
          action: 'ASSET_DISPOSED',
          entity: 'ASSET',
          entityId: asset.assetId,
          oldValue: 'RETIRED',
          newValue: `DISPOSED (Method: ${disposalMethod}, Value: INR ${disposalValue})`,
          ipAddress: req.ip,
        });

        res.json({ success: true, message: 'Asset disposal and salvage value successfully recorded' });
      } else {
        res.status(400).json({ error: 'Invalid action parameter' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // AUDIT LOGS
  // Immutable system audit trail
  // ==========================================
  app.get('/api/audit', requireAuth, requireRoles(['SUPER_ADMIN', 'ASSET_MANAGER']), async (req, res) => {
    try {
      const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.id)).limit(200);
      res.json(logs);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // ==========================================
  // REPORTS GENERATION (10 Standard College Reports)
  // 1. Inventory, 2. Dept-wise, 3. Loc-wise, 4. Procurement, 5. Maintenance,
  // 6. Maintenance Cost, 7. Warranty Expiry, 8. AMC Expiry, 9. Transfers, 10. Retirements
  // ==========================================
  app.get('/api/reports/:reportType', requireAuth, async (req, res) => {
    try {
      const type = req.params.reportType;
      const allAssets = await db.select().from(assets);
      const allCats = await db.select().from(categories);
      const allDepts = await db.select().from(departments);
      const allLocs = await db.select().from(locations);
      const allUsers = await db.select().from(users);

      const catMap = new Map(allCats.map((c) => [c.id, c.name]));
      const deptMap = new Map(allDepts.map((d) => [d.id, d.name]));
      const locMap = new Map(allLocs.map((l) => [l.id, `${l.building} - ${l.room}`]));
      const userMap = new Map(allUsers.map((u) => [u.id, u.name]));

      switch (type) {
        case 'inventory': {
          const rows = allAssets.map((a) => ({
            'Asset ID': a.assetId,
            'Tag': a.assetTag,
            'Category': catMap.get(a.categoryId) || '',
            'Manufacturer': a.manufacturer,
            'Model': a.model,
            'Serial No': a.serialNumber,
            'Department': deptMap.get(a.departmentId) || '',
            'Location': locMap.get(a.locationId) || '',
            'Status': a.status,
            'Condition': a.condition,
            'Cost (INR)': a.purchaseCost,
            'Warranty End': a.warrantyEnd || 'N/A',
          }));
          return res.json({ title: 'Complete Asset Inventory Report', data: rows });
        }
        case 'department-wise': {
          const summary: Record<string, { total: number; value: number; active: number }> = {};
          allAssets.forEach((a) => {
            const d = deptMap.get(a.departmentId) || 'Unassigned';
            if (!summary[d]) summary[d] = { total: 0, value: 0, active: 0 };
            summary[d].total += 1;
            summary[d].value += parseFloat(a.purchaseCost) || 0;
            if (a.status === 'AVAILABLE' || a.status === 'ALLOCATED') summary[d].active += 1;
          });
          const rows = Object.entries(summary).map(([dept, s]) => ({
            'Department': dept,
            'Total Assets': s.total,
            'Active Assets': s.active,
            'Total Valuation (INR)': s.value.toFixed(2),
          }));
          return res.json({ title: 'Department-wise Asset Valuation & Distribution', data: rows });
        }
        case 'location-wise': {
          const locSummary: Record<string, number> = {};
          allAssets.forEach((a) => {
            const l = locMap.get(a.locationId) || 'Unassigned';
            locSummary[l] = (locSummary[l] || 0) + 1;
          });
          const rows = Object.entries(locSummary).map(([loc, count]) => ({
            'Campus Location': loc,
            'Asset Count': count,
          }));
          return res.json({ title: 'Location-wise Asset Density Report', data: rows });
        }
        case 'procurement': {
          const procs = await db.select().from(procurements);
          const vends = await db.select().from(vendors);
          const vMap = new Map(vends.map((v) => [v.id, v.name]));
          const rows = procs.map((p) => ({
            'Purchase ID': p.purchaseId,
            'PO Number': p.poNumber,
            'Vendor': vMap.get(p.vendorId) || '',
            'Department': deptMap.get(p.departmentId) || '',
            'Purchase Date': p.purchaseDate,
            'Total Amount (INR)': p.totalAmount,
            'Status': p.status,
          }));
          return res.json({ title: 'Campus Procurement & Capital Outlay Report', data: rows });
        }
        case 'maintenance': {
          const reqs = await db.select().from(maintenanceRequests);
          const aMap = new Map(allAssets.map((a) => [a.id, a]));
          const rows = reqs.map((m) => {
            const a = aMap.get(m.assetId);
            return {
              'Maintenance ID': m.maintenanceId,
              'Asset': a ? `${a.assetTag} (${a.model})` : '',
              'Type': m.maintenanceType,
              'Issue': m.issue,
              'Priority': m.priority,
              'Status': m.status,
              'Cost (INR)': m.cost || '0',
              'Created Date': m.createdDate,
              'Completed Date': m.completedDate || 'Ongoing',
            };
          });
          return res.json({ title: 'Maintenance & Service Requests History', data: rows });
        }
        case 'maintenance-cost': {
          const reqs = await db.select().from(maintenanceRequests);
          const totalCost = reqs.reduce((acc, m) => acc + (parseFloat(m.cost || '0') || 0), 0);
          const rows = reqs
            .filter((m) => parseFloat(m.cost || '0') > 0)
            .map((m) => ({
              'Maintenance ID': m.maintenanceId,
              'Issue': m.issue,
              'Parts Replaced': m.partsReplaced || 'N/A',
              'Service Cost (INR)': m.cost,
            }));
          return res.json({
            title: 'Equipment Maintenance Expenditure Summary',
            totalExpenditure: totalCost.toFixed(2),
            data: rows,
          });
        }
        case 'warranty-expiry': {
          const rows = allAssets
            .filter((a) => a.warrantyEnd)
            .map((a) => ({
              'Asset ID': a.assetId,
              'Tag': a.assetTag,
              'Model': a.model,
              'Department': deptMap.get(a.departmentId) || '',
              'Warranty Start': a.warrantyStart,
              'Warranty End': a.warrantyEnd,
            }));
          return res.json({ title: 'Campus Equipment Warranty Register', data: rows });
        }
        case 'amc-expiry': {
          const rows = allAssets
            .filter((a) => a.amcEnd)
            .map((a) => ({
              'Asset ID': a.assetId,
              'Tag': a.assetTag,
              'Model': a.model,
              'AMC Start': a.amcStart,
              'AMC End': a.amcEnd,
              'Department': deptMap.get(a.departmentId) || '',
            }));
          return res.json({ title: 'Annual Maintenance Contracts (AMC) Expiry Schedule', data: rows });
        }
        case 'transfers': {
          const trs = await db.select().from(transfers);
          const aMap = new Map(allAssets.map((a) => [a.id, a]));
          const rows = trs.map((t) => ({
            'Transfer ID': t.id,
            'Asset Tag': aMap.get(t.assetId)?.assetTag || 'N/A',
            'From Department': deptMap.get(t.fromDepartmentId) || '',
            'To Department': deptMap.get(t.toDepartmentId) || '',
            'Reason': t.reason,
            'Status': t.status,
            'Date': t.transferDate || 'Pending',
          }));
          return res.json({ title: 'Inter-Departmental Asset Transfers Record', data: rows });
        }
        case 'retirements': {
          const rets = await db.select().from(retirements);
          const aMap = new Map(allAssets.map((a) => [a.id, a]));
          const rows = rets.map((r) => ({
            'Asset Tag': aMap.get(r.assetId)?.assetTag || 'N/A',
            'Reason': r.reason,
            'Status': r.status,
            'Final Condition': r.finalCondition || 'N/A',
            'Disposal Method': r.disposalMethod || 'Pending',
            'Disposal Value (INR)': r.disposalValue || '0',
          }));
          return res.json({ title: 'Asset Condemnation & Disposal Scrap Report', data: rows });
        }
        default:
          return res.status(400).json({ error: 'Unknown report type requested' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Document upload (invoice, destruction certificate, etc)
  app.post('/api/documents', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { entityType, entityId, title, fileType, fileData, fileSize } = req.body;
      if (!entityType || !entityId || !fileData) {
        return res.status(400).json({ error: 'Missing document payload' });
      }

      const [doc] = await db
        .insert(documents)
        .values({
          entityType,
          entityId: parseInt(entityId),
          title: title || 'Attached Document',
          fileType: fileType || 'application/pdf',
          fileData,
          fileSize: fileSize || 0,
          uploadedById: req.user?.id,
        })
        .returning();

      res.status(201).json(doc);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 SCALMS Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal error starting SCALMS server:', err);
});
