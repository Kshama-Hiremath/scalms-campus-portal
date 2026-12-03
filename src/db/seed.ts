import { db } from './index.ts';
import {
  roles,
  departments,
  locations,
  categories,
  vendors,
  users,
  procurements,
  assets,
  allocations,
  maintenanceRequests,
  transfers,
  retirements,
  lifecycleEvents,
  auditLogs,
  maintenanceRecords,
  documents,
  notifications,
} from './schema.ts';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';

export async function seedDatabase() {
  console.log('Checking database seeding status...');
  const existingAssets = await db.select().from(assets);
  if (existingAssets.length >= 50) {
    console.log('Database already fully seeded with 50 assets, skipping duplicate seed.');
    return;
  }

  console.log('Seeding Smart Campus Asset Lifecycle Management System (SCALMS)...');

  // 1. Roles
  const roleList = [
    { name: 'SUPER_ADMIN', description: 'Full system administrative access' },
    { name: 'PROCUREMENT_OFFICER', description: 'Manages vendors, purchase orders, invoices and registrations' },
    { name: 'ASSET_MANAGER', description: 'Oversees campus assets, allocations, transfers and retirement lifecycle' },
    { name: 'TECHNICIAN', description: 'Services hardware, handles maintenance tickets and work orders' },
    { name: 'DEPARTMENT_HEAD', description: 'Head of academic/admin department; requests and approves transfers' },
    { name: 'STAFF', description: 'Faculty and staff with custody of assigned hardware & reporting capabilities' },
  ];
  await db.insert(roles).values(roleList);

  // 2. Departments (5 Departments)
  const deptList = [
    { name: 'Computer Science & Engineering', description: 'CSE Department with 8 computing labs and AI cluster', head: 'Dr. Ramesh Sharma' },
    { name: 'Information Science & Engineering', description: 'ISE Department software engineering & networking wings', head: 'Dr. Sunita Rao' },
    { name: 'Electronics & Communication', description: 'ECE Department IoT, VLSI and signal processing laboratories', head: 'Dr. K. V. Narayana' },
    { name: 'Mechanical Engineering', description: 'CAD/CAM studios, robotics cell and thermodynamic workshop', head: 'Prof. Anand Joshi' },
    { name: 'Central Campus Administration', description: 'Registrar, Finance, Examination & Central IT Infrastructure', head: 'Dr. P. K. Kulkarni' },
  ];
  const insertedDepts = await db.insert(departments).values(deptList).returning();

  // 3. Locations (10 Locations)
  const locList = [
    { building: 'APJ Abdul Kalam Block', floor: 'Ground Floor', room: 'Server Room 001', description: 'High-density rack servers and edge router stack' },
    { building: 'APJ Abdul Kalam Block', floor: '1st Floor', room: 'CSE Lab 102', description: 'High-performance AI workstation laboratory' },
    { building: 'APJ Abdul Kalam Block', floor: '2nd Floor', room: 'ISE Lab 204', description: 'Full-stack software engineering laboratory' },
    { building: 'Visvesvaraya Academic Block', floor: '3rd Floor', room: 'ECE IoT Lab 301', description: 'Microcontroller, FPGA and embedded testing lab' },
    { building: 'Visvesvaraya Academic Block', floor: '1st Floor', room: 'Robotics Center 110', description: 'Mechatronics and automation workspace' },
    { building: 'Central Administrative Complex', floor: 'Ground Floor', room: 'Finance Bureau G-08', description: 'Accounts, billing and payroll terminals' },
    { building: 'Central Administrative Complex', floor: '1st Floor', room: 'Registrar Office 101', description: 'Principal & Executive conference suite' },
    { building: 'Central Library Building', floor: '2nd Floor', room: 'Digital Library & Seminar Hall', description: 'Multimedia projectors and e-resource terminals' },
    { building: 'Science & Humanities Block', floor: 'Ground Floor', room: 'Language & Physics Lab', description: 'Language listening consoles and optics rigs' },
    { building: 'Campus Tech Center', floor: 'Basement', room: 'Hardware & Repair Workshop B-04', description: 'Technician diagnostics and AMC testing bench' },
  ];
  const insertedLocs = await db.insert(locations).values(locList).returning();

  // 4. Categories (10 Categories)
  const catList = [
    { name: 'Laptop', description: 'Faculty and mobile development laptops' },
    { name: 'Desktop Workstation', description: 'High compute student lab workstations' },
    { name: 'Monitor & Display', description: 'Color-calibrated IPS displays and panels' },
    { name: 'Projector & Smart Screen', description: 'Classroom laser projectors and interactive smartboards' },
    { name: 'Enterprise Printer / Scanner', description: 'Heavy-duty networked duplex laser printers' },
    { name: 'Rack Server', description: 'Blade servers, virtualization hosts and storage arrays' },
    { name: 'Core Router & Switch', description: 'Managed Layer-3 Gigabit campus network switches' },
    { name: 'Laboratory Equipment', description: 'Oscilloscopes, spectrum analyzers, 3D printers' },
    { name: 'Ergonomic Furniture', description: 'Lab modular benches and heavy duty ergonomic chairs' },
    { name: 'Uninterruptible Power Supply (UPS)', description: 'Online 10kVA to 40kVA battery backup systems' },
  ];
  const insertedCats = await db.insert(categories).values(catList).returning();

  // 5. Vendors (5 Vendors)
  const vendorList = [
    {
      name: 'Dell Technologies India Pvt Ltd',
      contactPerson: 'Arun Varma',
      phone: '+91 98450 11223',
      email: 'enterprise.support@dell-india.com',
      address: 'Divyasree Greens, Koramangala Inner Ring Rd, Bengaluru, Karnataka 560071',
      taxGstInfo: 'GSTIN: 29AAACD4231E1ZV',
      status: 'ACTIVE',
    },
    {
      name: 'Cisco Systems Capital India',
      contactPerson: 'Meera Nambiar',
      phone: '+91 98801 44556',
      email: 'sales.south@cisco-dist.in',
      address: 'SEZ Cessna Business Park, Kadubeesanahalli, Bengaluru 560103',
      taxGstInfo: 'GSTIN: 29AABCC6199D1ZT',
      status: 'ACTIVE',
    },
    {
      name: 'HP India Enterprise Solutions',
      contactPerson: 'Sandeep Ghosh',
      phone: '+91 97312 88990',
      email: 'commercial.desktops@hp.com',
      address: 'Electronic City Phase 1, Hosur Road, Bengaluru 560100',
      taxGstInfo: 'GSTIN: 29AAACH1822K1Z9',
      status: 'ACTIVE',
    },
    {
      name: 'Epson India Visual Instruments',
      contactPerson: 'Pooja Hegde',
      phone: '+91 99002 33112',
      email: 'edu.solutions@epson.co.in',
      address: 'Millers Tank Bund Road, Vasanth Nagar, Bengaluru 560052',
      taxGstInfo: 'GSTIN: 29AABCE9981F1Z3',
      status: 'ACTIVE',
    },
    {
      name: 'Godrej Interio Campus Furniture',
      contactPerson: 'Rajesh Kulkarni',
      phone: '+91 98440 77665',
      email: 'institutional.sales@godrej.com',
      address: 'Peenya Industrial Area 2nd Stage, Bengaluru 560058',
      taxGstInfo: 'GSTIN: 29AAACG1209M1ZH',
      status: 'ACTIVE',
    },
  ];
  const insertedVendors = await db.insert(vendors).values(vendorList).returning();

  // 6. Users (1 Super Admin, 2 Procurement Officers, 2 Asset Managers, 3 Technicians, 5 Dept Heads, 10 Staff)
  const defaultPasswordHash = await bcrypt.hash('College@123', 10);

  const usersToInsert = [
    // 1 Super Admin
    {
      email: 'admin@bmsit.ac.in',
      name: 'Dr. Suresh Babu (Chief ICT Director)',
      passwordHash: defaultPasswordHash,
      role: 'SUPER_ADMIN',
      departmentId: insertedDepts[4].id,
      designation: 'Chief Information & Systems Officer',
      phone: '+91 94480 00001',
    },
    // 2 Procurement Officers
    {
      email: 'procurement.officer1@bmsit.ac.in',
      name: 'Venkatesh Prasad',
      passwordHash: defaultPasswordHash,
      role: 'PROCUREMENT_OFFICER',
      departmentId: insertedDepts[4].id,
      designation: 'Senior Purchase Executive',
      phone: '+91 94480 00002',
    },
    {
      email: 'procurement.officer2@bmsit.ac.in',
      name: 'Ananya Deshmukh',
      passwordHash: defaultPasswordHash,
      role: 'PROCUREMENT_OFFICER',
      departmentId: insertedDepts[4].id,
      designation: 'Asset Procurement Specialist',
      phone: '+91 94480 00003',
    },
    // 2 Asset Managers
    {
      email: 'asset.manager1@bmsit.ac.in',
      name: 'Kavitha Ramachandran',
      passwordHash: defaultPasswordHash,
      role: 'ASSET_MANAGER',
      departmentId: insertedDepts[4].id,
      designation: 'Campus Asset Registrar',
      phone: '+91 94480 00004',
    },
    {
      email: 'asset.manager2@bmsit.ac.in',
      name: 'Harish Chandra',
      passwordHash: defaultPasswordHash,
      role: 'ASSET_MANAGER',
      departmentId: insertedDepts[0].id,
      designation: 'IT Infrastructure Custodian',
      phone: '+91 94480 00005',
    },
    // 3 Technicians
    {
      email: 'tech.hardware@bmsit.ac.in',
      name: 'Raghuveer Naik (Hardware Lead)',
      passwordHash: defaultPasswordHash,
      role: 'TECHNICIAN',
      departmentId: insertedDepts[4].id,
      designation: 'Senior Hardware Specialist',
      phone: '+91 94480 00006',
    },
    {
      email: 'tech.network@bmsit.ac.in',
      name: 'Deepak Acharya (Network Tech)',
      passwordHash: defaultPasswordHash,
      role: 'TECHNICIAN',
      departmentId: insertedDepts[4].id,
      designation: 'Network & Telecom Engineer',
      phone: '+91 94480 00007',
    },
    {
      email: 'tech.electronics@bmsit.ac.in',
      name: 'Shankar Murthy',
      passwordHash: defaultPasswordHash,
      role: 'TECHNICIAN',
      departmentId: insertedDepts[2].id,
      designation: 'Lab Instrumentation Technician',
      phone: '+91 94480 00008',
    },
    // 5 Department Heads
    {
      email: 'hod.cse@bmsit.ac.in',
      name: 'Dr. Ramesh Sharma (HOD CSE)',
      passwordHash: defaultPasswordHash,
      role: 'DEPARTMENT_HEAD',
      departmentId: insertedDepts[0].id,
      designation: 'Professor & Head of CSE',
      phone: '+91 94480 00010',
    },
    {
      email: 'hod.ise@bmsit.ac.in',
      name: 'Dr. Sunita Rao (HOD ISE)',
      passwordHash: defaultPasswordHash,
      role: 'DEPARTMENT_HEAD',
      departmentId: insertedDepts[1].id,
      designation: 'Professor & Head of ISE',
      phone: '+91 94480 00011',
    },
    {
      email: 'hod.ece@bmsit.ac.in',
      name: 'Dr. K. V. Narayana (HOD ECE)',
      passwordHash: defaultPasswordHash,
      role: 'DEPARTMENT_HEAD',
      departmentId: insertedDepts[2].id,
      designation: 'Professor & Head of ECE',
      phone: '+91 94480 00012',
    },
    {
      email: 'hod.mech@bmsit.ac.in',
      name: 'Prof. Anand Joshi (HOD Mech)',
      passwordHash: defaultPasswordHash,
      role: 'DEPARTMENT_HEAD',
      departmentId: insertedDepts[3].id,
      designation: 'Associate Professor & Head of Mech',
      phone: '+91 94480 00013',
    },
    {
      email: 'hod.admin@bmsit.ac.in',
      name: 'Dr. P. K. Kulkarni (Dean Admin)',
      passwordHash: defaultPasswordHash,
      role: 'DEPARTMENT_HEAD',
      departmentId: insertedDepts[4].id,
      designation: 'Dean of Campus Administration',
      phone: '+91 94480 00014',
    },
    // 10 Staff / Faculty
    { email: 'prof.aditya@bmsit.ac.in', name: 'Prof. Aditya Kashyap', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[0].id, designation: 'Assistant Professor (CSE)', phone: '+91 94480 00021' },
    { email: 'prof.priya@bmsit.ac.in', name: 'Prof. Priya Swaminathan', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[0].id, designation: 'Assistant Professor (AI/ML)', phone: '+91 94480 00022' },
    { email: 'prof.karthik@bmsit.ac.in', name: 'Prof. Karthik S', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[1].id, designation: 'Associate Professor (Cloud Computing)', phone: '+91 94480 00023' },
    { email: 'prof.meenakshi@bmsit.ac.in', name: 'Dr. Meenakshi Sundaram', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[1].id, designation: 'Assistant Professor (Cybersecurity)', phone: '+91 94480 00024' },
    { email: 'prof.vikram@bmsit.ac.in', name: 'Prof. Vikram Tejas', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[2].id, designation: 'Assistant Professor (VLSI)', phone: '+91 94480 00025' },
    { email: 'prof.sneha@bmsit.ac.in', name: 'Prof. Sneha Patil', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[2].id, designation: 'Assistant Professor (Embedded Systems)', phone: '+91 94480 00026' },
    { email: 'prof.manjunath@bmsit.ac.in', name: 'Prof. Manjunath Bhat', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[3].id, designation: 'Assistant Professor (Robotics)', phone: '+91 94480 00027' },
    { email: 'prof.bhavana@bmsit.ac.in', name: 'Prof. Bhavana Reddy', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[3].id, designation: 'Assistant Professor (Design & CAD)', phone: '+91 94480 00028' },
    { email: 'finance.officer@bmsit.ac.in', name: 'Shri. S. V. Rangaswamy', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[4].id, designation: 'Chief Finance Officer', phone: '+91 94480 00029' },
    { email: 'library.incharge@bmsit.ac.in', name: 'Smt. Geetha V', passwordHash: defaultPasswordHash, role: 'STAFF', departmentId: insertedDepts[4].id, designation: 'Head Librarian', phone: '+91 94480 00030' },
  ];

  const insertedUsers = await db.insert(users).values(usersToInsert).returning();
  const adminUser = insertedUsers[0];
  const procOfficer = insertedUsers[1];
  const assetMgr = insertedUsers[3];
  const technicianUser = insertedUsers[5];

  // 7. Procurements (6 Realistic College POs)
  const procList = [
    {
      purchaseId: 'PO-2025-00101',
      poNumber: 'BMSIT/PUR/2025/101',
      vendorId: insertedVendors[0].id, // Dell
      departmentId: insertedDepts[0].id, // CSE
      purchaseDate: '2025-06-15',
      totalAmount: '1450000.00',
      invoiceNumber: 'DELL-IN-99201',
      invoiceDocumentUrl: '/docs/invoice-dell-101.pdf',
      warrantyPeriodMonths: 36,
      status: 'COMPLETED',
      remarks: 'Bulk procurement of Dell Latitude faculty laptops and Precision AI rigs',
      createdById: procOfficer.id,
    },
    {
      purchaseId: 'PO-2025-00102',
      poNumber: 'BMSIT/PUR/2025/102',
      vendorId: insertedVendors[1].id, // Cisco
      departmentId: insertedDepts[4].id, // Central IT
      purchaseDate: '2025-08-20',
      totalAmount: '820000.00',
      invoiceNumber: 'CISCO-DIR-4421',
      invoiceDocumentUrl: '/docs/invoice-cisco-102.pdf',
      warrantyPeriodMonths: 60,
      status: 'COMPLETED',
      remarks: 'Campus Core 48-port PoE+ Managed Gigabit Switches',
      createdById: procOfficer.id,
    },
    {
      purchaseId: 'PO-2025-00103',
      poNumber: 'BMSIT/PUR/2025/103',
      vendorId: insertedVendors[2].id, // HP
      departmentId: insertedDepts[1].id, // ISE
      purchaseDate: '2025-10-10',
      totalAmount: '1280000.00',
      invoiceNumber: 'HP-BLR-8812',
      invoiceDocumentUrl: '/docs/invoice-hp-103.pdf',
      warrantyPeriodMonths: 36,
      status: 'COMPLETED',
      remarks: 'HP ProDesk Mini Lab Workstations and IPS Frameless Panels',
      createdById: procOfficer.id,
    },
    {
      purchaseId: 'PO-2026-00104',
      poNumber: 'BMSIT/PUR/2026/104',
      vendorId: insertedVendors[3].id, // Epson
      departmentId: insertedDepts[2].id, // ECE
      purchaseDate: '2026-01-14',
      totalAmount: '340000.00',
      invoiceNumber: 'EPSON-SO-1129',
      invoiceDocumentUrl: '/docs/invoice-epson-104.pdf',
      warrantyPeriodMonths: 24,
      status: 'COMPLETED',
      remarks: 'Ultra short throw interactive laser classroom projectors',
      createdById: procOfficer.id,
    },
    {
      purchaseId: 'PO-2026-00105',
      poNumber: 'BMSIT/PUR/2026/105',
      vendorId: insertedVendors[4].id, // Godrej
      departmentId: insertedDepts[3].id, // Mech
      purchaseDate: '2026-02-05',
      totalAmount: '510000.00',
      invoiceNumber: 'GODREJ-INST-771',
      invoiceDocumentUrl: '/docs/invoice-godrej-105.pdf',
      warrantyPeriodMonths: 60,
      status: 'RECEIVED',
      remarks: 'Modular lab ESD anti-static workbenches and ergonomic seating',
      createdById: procOfficer.id,
    },
    {
      purchaseId: 'PO-2026-00106',
      poNumber: 'BMSIT/PUR/2026/106',
      vendorId: insertedVendors[0].id, // Dell
      departmentId: insertedDepts[0].id, // CSE
      purchaseDate: '2026-03-01',
      totalAmount: '950000.00',
      invoiceNumber: 'DELL-DRAFT-091',
      invoiceDocumentUrl: '',
      warrantyPeriodMonths: 36,
      status: 'ORDERED',
      remarks: 'Upcoming PowerEdge R760 2U rack server nodes for AI cloud',
      createdById: procOfficer.id,
    },
  ];

  const insertedProcurements = await db.insert(procurements).values(procList).returning();

  // 8. 50 Realistic Campus Assets across Indian Engineering College departments
  const sampleAssetConfigs = [
    // Laptops
    { tag: 'BMSIT-CSE-LAP-001', sn: 'DELL-LAT-7430-881', cat: 0, mfr: 'Dell', model: 'Latitude 7430 Core i7 32GB', cost: '85000.00', dept: 0, loc: 1, user: 13, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-CSE-LAP-002', sn: 'DELL-LAT-7430-882', cat: 0, mfr: 'Dell', model: 'Latitude 7430 Core i7 32GB', cost: '85000.00', dept: 0, loc: 1, user: 14, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-ISE-LAP-003', sn: 'DELL-LAT-5440-101', cat: 0, mfr: 'Dell', model: 'Latitude 5440 Core i5 16GB', cost: '65000.00', dept: 1, loc: 2, user: 15, cond: 'GOOD', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-ISE-LAP-004', sn: 'DELL-LAT-5440-102', cat: 0, mfr: 'Dell', model: 'Latitude 5440 Core i5 16GB', cost: '65000.00', dept: 1, loc: 2, user: 16, cond: 'GOOD', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-ECE-LAP-005', sn: 'DELL-LAT-5440-103', cat: 0, mfr: 'Dell', model: 'Latitude 5440 Core i5 16GB', cost: '65000.00', dept: 2, loc: 3, user: 17, cond: 'GOOD', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-ECE-LAP-006', sn: 'DELL-LAT-5440-104', cat: 0, mfr: 'Dell', model: 'Latitude 5440 Core i5 16GB', cost: '65000.00', dept: 2, loc: 3, user: 18, cond: 'GOOD', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-MCH-LAP-007', sn: 'DELL-PREC-3580-01', cat: 0, mfr: 'Dell', model: 'Precision 3580 CAD Workstation', cost: '115000.00', dept: 3, loc: 4, user: 19, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-MCH-LAP-008', sn: 'DELL-PREC-3580-02', cat: 0, mfr: 'Dell', model: 'Precision 3580 CAD Workstation', cost: '115000.00', dept: 3, loc: 4, user: 20, cond: 'FAIR', status: 'UNDER_MAINTENANCE', p: 0 },
    { tag: 'BMSIT-ADM-LAP-009', sn: 'HP-ELT-840-G9-01', cat: 0, mfr: 'HP', model: 'EliteBook 840 G9 Core i7', cost: '82000.00', dept: 4, loc: 5, user: 21, cond: 'EXCELLENT', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-ADM-LAP-010', sn: 'HP-ELT-840-G9-02', cat: 0, mfr: 'HP', model: 'EliteBook 840 G9 Core i7', cost: '82000.00', dept: 4, loc: 7, user: 22, cond: 'GOOD', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-IT-LAP-000245', sn: 'DELL-LAT-7440-245', cat: 0, mfr: 'Dell', model: 'Latitude 7440 Core Ultra 7', cost: '98000.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 0 },
    { tag: 'BMSIT-CSE-LAP-012', sn: 'DELL-LAT-7420-OLD', cat: 0, mfr: 'Dell', model: 'Latitude 7420 Core i5', cost: '62000.00', dept: 0, loc: 9, user: null, cond: 'POOR', status: 'RETIREMENT_PENDING', p: 0 },
    { tag: 'BMSIT-CSE-LAP-013', sn: 'LEN-T480-DISP-01', cat: 0, mfr: 'Lenovo', model: 'ThinkPad T480 Core i5 8th Gen', cost: '58000.00', dept: 0, loc: 9, user: null, cond: 'DAMAGED', status: 'DISPOSED', p: 0 },
    { tag: 'BMSIT-ISE-LAP-014', sn: 'HP-PB-440-RET-01', cat: 0, mfr: 'HP', model: 'ProBook 440 G6', cost: '52000.00', dept: 1, loc: 9, user: null, cond: 'POOR', status: 'RETIRED', p: 2 },

    // Desktops Workstations
    { tag: 'BMSIT-CSE-DSK-015', sn: 'HP-PD-G9-CSE-01', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Tower 32GB', cost: '64000.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-CSE-DSK-016', sn: 'HP-PD-G9-CSE-02', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Tower 32GB', cost: '64000.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-CSE-DSK-017', sn: 'HP-PD-G9-CSE-03', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Tower 32GB', cost: '64000.00', dept: 0, loc: 1, user: null, cond: 'GOOD', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-ISE-DSK-018', sn: 'HP-PD-G9-ISE-04', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Tower 32GB', cost: '64000.00', dept: 1, loc: 2, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-ISE-DSK-019', sn: 'HP-PD-G9-ISE-05', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Tower 32GB', cost: '64000.00', dept: 1, loc: 2, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-ECE-DSK-020', sn: 'DELL-OPT-7010-01', cat: 1, mfr: 'Dell', model: 'OptiPlex 7010 Tower i7', cost: '71000.00', dept: 2, loc: 3, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 0 },
    { tag: 'BMSIT-MCH-DSK-021', sn: 'DELL-PREC-3660-01', cat: 1, mfr: 'Dell', model: 'Precision 3660 Tower RTX 4000', cost: '145000.00', dept: 3, loc: 4, user: null, cond: 'GOOD', status: 'AVAILABLE', p: 0 },
    { tag: 'BMSIT-ADM-DSK-022', sn: 'HP-PD-400-ADM-01', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Core i5 16GB', cost: '56000.00', dept: 4, loc: 5, user: 21, cond: 'EXCELLENT', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-ADM-DSK-023', sn: 'HP-PD-400-ADM-02', cat: 1, mfr: 'HP', model: 'ProDesk 400 G9 Core i5 16GB', cost: '56000.00', dept: 4, loc: 6, user: 12, cond: 'GOOD', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-CSE-DSK-024', sn: 'HP-PD-400-DAM-01', cat: 1, mfr: 'HP', model: 'ProDesk 400 Motherboard Fault', cost: '56000.00', dept: 0, loc: 9, user: null, cond: 'DAMAGED', status: 'DAMAGED', p: 2 },

    // Monitors
    { tag: 'BMSIT-DISP-MON-025', sn: 'DELL-P2422H-010', cat: 2, mfr: 'Dell', model: 'Professional P2422H 24-inch FHD', cost: '14500.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 0 },
    { tag: 'BMSIT-DISP-MON-026', sn: 'DELL-P2422H-011', cat: 2, mfr: 'Dell', model: 'Professional P2422H 24-inch FHD', cost: '14500.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 0 },
    { tag: 'BMSIT-DISP-MON-027', sn: 'DELL-U2723QE-01', cat: 2, mfr: 'Dell', model: 'UltraSharp U2723QE 4K IPS USB-C', cost: '46000.00', dept: 0, loc: 1, user: 13, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-DISP-MON-028', sn: 'HP-E24-G5-001', cat: 2, mfr: 'HP', model: 'E24 G5 FHD Ergonomic Display', cost: '13800.00', dept: 1, loc: 2, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },
    { tag: 'BMSIT-DISP-MON-029', sn: 'HP-E24-G5-002', cat: 2, mfr: 'HP', model: 'E24 G5 FHD Ergonomic Display', cost: '13800.00', dept: 1, loc: 2, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 2 },

    // Projectors & Smartboards
    { tag: 'BMSIT-PROJ-LAS-030', sn: 'EPS-EB-L200F-01', cat: 3, mfr: 'Epson', model: 'EB-L200F Laser 4500 Lumens FHD', cost: '115000.00', dept: 0, loc: 1, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 3 },
    { tag: 'BMSIT-PROJ-LAS-031', sn: 'EPS-EB-L200F-02', cat: 3, mfr: 'Epson', model: 'EB-L200F Laser 4500 Lumens FHD', cost: '115000.00', dept: 1, loc: 2, user: null, cond: 'EXCELLENT', status: 'AVAILABLE', p: 3 },
    { tag: 'BMSIT-PROJ-LAS-032', sn: 'EPS-EB-735F-03', cat: 3, mfr: 'Epson', model: 'EB-735F Ultra-Short Throw Touch', cost: '145000.00', dept: 4, loc: 7, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 3 },
    { tag: 'BMSIT-PROJ-OLD-033', sn: 'BENQ-MX550-RET', cat: 3, mfr: 'BenQ', model: 'MX550 XGA Bulb Projector (Exhausted)', cost: '38000.00', dept: 2, loc: 9, user: null, cond: 'POOR', status: 'RETIRED', p: 3 },

    // Printers & Scanners
    { tag: 'BMSIT-PRN-NET-034', sn: 'HP-LJ-M428FDW-01', cat: 4, mfr: 'HP', model: 'LaserJet Pro MFP M428fdw Duplex', cost: '48000.00', dept: 4, loc: 5, user: 21, cond: 'EXCELLENT', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-PRN-NET-035', sn: 'HP-LJ-M428FDW-02', cat: 4, mfr: 'HP', model: 'LaserJet Pro MFP M428fdw Duplex', cost: '48000.00', dept: 4, loc: 6, user: 12, cond: 'GOOD', status: 'ALLOCATED', p: 2 },
    { tag: 'BMSIT-PRN-DEP-036', sn: 'CANON-IR-2630-01', cat: 4, mfr: 'Canon', model: 'imageRUNNER 2630i Multi-tray', cost: '185000.00', dept: 0, loc: 1, user: null, cond: 'GOOD', status: 'UNDER_MAINTENANCE', p: 2 },

    // Rack Servers
    { tag: 'BMSIT-SRV-RCK-037', sn: 'DELL-R750-AI-01', cat: 5, mfr: 'Dell', model: 'PowerEdge R750 2x Intel Xeon Gold', cost: '420000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-SRV-RCK-038', sn: 'DELL-R750-WEB-02', cat: 5, mfr: 'Dell', model: 'PowerEdge R750 Campus ERP Node', cost: '390000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-SRV-STG-039', sn: 'SYN-RS3621RP-01', cat: 5, mfr: 'Synology', model: 'RackStation RS3621RPxs 120TB SAN', cost: '340000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-SRV-OLD-040', sn: 'IBM-X3650-RET-01', cat: 5, mfr: 'IBM', model: 'System x3650 M4 Dual Xeon (Decom)', cost: '210000.00', dept: 4, loc: 9, user: null, cond: 'POOR', status: 'RETIRED', p: 0 },

    // Routers & Switches
    { tag: 'BMSIT-NET-SWT-041', sn: 'CISCO-C9300-48P-01', cat: 6, mfr: 'Cisco', model: 'Catalyst 9300 48P PoE+ Gigabit', cost: '220000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 1 },
    { tag: 'BMSIT-NET-SWT-042', sn: 'CISCO-C9300-48P-02', cat: 6, mfr: 'Cisco', model: 'Catalyst 9300 48P PoE+ Gigabit', cost: '220000.00', dept: 4, loc: 1, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 1 },
    { tag: 'BMSIT-NET-SWT-043', sn: 'CISCO-C9300-48P-03', cat: 6, mfr: 'Cisco', model: 'Catalyst 9300 48P PoE+ Gigabit', cost: '220000.00', dept: 4, loc: 2, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 1 },
    { tag: 'BMSIT-NET-EDG-044', sn: 'CISCO-ISR-4451-01', cat: 6, mfr: 'Cisco', model: '4451-X Gigabit WAN Security Router', cost: '310000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 1 },

    // Laboratory Equipment
    { tag: 'BMSIT-LAB-EQP-045', sn: 'TEK-TBS2104B-01', cat: 7, mfr: 'Tektronix', model: 'Digital Storage Oscilloscope 100MHz', cost: '82000.00', dept: 2, loc: 3, user: 17, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-LAB-EQP-046', sn: 'KEYSIGHT-DSOX-01', cat: 7, mfr: 'Keysight', model: 'InfiniiVision DSOX1204G 200MHz', cost: '125000.00', dept: 2, loc: 3, user: 18, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
    { tag: 'BMSIT-LAB-3DP-047', sn: 'ULT-S5-3DP-01', cat: 7, mfr: 'Ultimaker', model: 'S5 Dual Extrusion 3D Printer', cost: '385000.00', dept: 3, loc: 4, user: 19, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },

    // Ergonomic Furniture
    { tag: 'BMSIT-FUR-MOD-048', sn: 'GODREJ-LAB-BNC-01', cat: 8, mfr: 'Godrej', model: 'Anti-Static Lab Workstation Module', cost: '45000.00', dept: 3, loc: 4, user: null, cond: 'NEW', status: 'REGISTERED', p: 4 },
    { tag: 'BMSIT-FUR-MOD-049', sn: 'GODREJ-LAB-BNC-02', cat: 8, mfr: 'Godrej', model: 'Anti-Static Lab Workstation Module', cost: '45000.00', dept: 3, loc: 4, user: null, cond: 'NEW', status: 'REGISTERED', p: 4 },

    // UPS
    { tag: 'BMSIT-PWR-UPS-050', sn: 'APC-SRV-20KVA-01', cat: 9, mfr: 'Schneider APC', model: 'Smart-UPS On-Line 20kVA Rackmount', cost: '280000.00', dept: 4, loc: 0, user: null, cond: 'EXCELLENT', status: 'ALLOCATED', p: 0 },
  ];

  console.log(`Generating QR codes and records for ${sampleAssetConfigs.length} assets...`);

  for (let i = 0; i < sampleAssetConfigs.length; i++) {
    const cfg = sampleAssetConfigs[i];
    const assetId = cfg.tag;
    const cat = insertedCats[cfg.cat];
    const dept = insertedDepts[cfg.dept];
    const loc = insertedLocs[cfg.loc];
    const proc = insertedProcurements[cfg.p];
    const assignedUser = cfg.user !== null ? insertedUsers[cfg.user] : null;

    // Generate real base64 data QR code for asset detail lookup
    const qrData = `SCALMS://asset/${assetId}?cat=${encodeURIComponent(cat.name)}&dept=${encodeURIComponent(dept.name)}`;
    const qrCodeUrl = await QRCode.toDataURL(qrData, { width: 256, margin: 2 });

    const [createdAsset] = await db
      .insert(assets)
      .values({
        assetId: assetId,
        assetTag: cfg.tag,
        serialNumber: cfg.sn,
        categoryId: cat.id,
        manufacturer: cfg.mfr,
        model: cfg.model,
        procurementId: proc.id,
        purchaseDate: proc.purchaseDate,
        purchaseCost: cfg.cost,
        warrantyStart: proc.purchaseDate,
        warrantyEnd: '2028-06-15', // active warranty
        amcStart: '2025-06-15',
        amcEnd: '2026-10-15',
        departmentId: dept.id,
        locationId: loc.id,
        assignedUserId: assignedUser ? assignedUser.id : null,
        condition: cfg.cond,
        status: cfg.status,
        description: `${cfg.mfr} ${cfg.model} deployed at ${loc.building}, ${loc.room}`,
        qrCodeUrl: qrCodeUrl,
      })
      .returning();

    // Add initial Lifecycle Events for every asset
    await db.insert(lifecycleEvents).values([
      {
        assetId: createdAsset.id,
        eventType: 'PROCURED',
        title: 'Asset Procured',
        description: `Purchased under PO ${proc.purchaseId} from ${insertedVendors[cfg.p % insertedVendors.length].name}`,
        userId: procOfficer.id,
        userName: procOfficer.name,
        locationName: 'Central Stores Receiving Dock',
        cost: cfg.cost,
      },
      {
        assetId: createdAsset.id,
        eventType: 'REGISTERED',
        title: 'Asset Tagged & Registered',
        description: `Barcoded as ${assetId} with serial number ${cfg.sn} and cataloged in SCALMS master registry.`,
        userId: assetMgr.id,
        userName: assetMgr.name,
        locationName: `${loc.building}, ${loc.room}`,
      },
    ]);

    // If allocated, create allocation record & lifecycle event
    if (cfg.status === 'ALLOCATED' && assignedUser) {
      await db.insert(allocations).values({
        assetId: createdAsset.id,
        userId: assignedUser.id,
        departmentId: dept.id,
        locationId: loc.id,
        allocationDate: '2025-07-01',
        expectedReturnDate: '2026-06-30',
        status: 'ACTIVE',
        allocatedById: assetMgr.id,
        notes: `Allocated to ${assignedUser.name} for official academic & research responsibilities.`,
      });

      await db.insert(lifecycleEvents).values({
        assetId: createdAsset.id,
        eventType: 'ALLOCATED',
        title: 'Asset Allocated to Custodian',
        description: `Formally handed over to ${assignedUser.name} (${assignedUser.designation}) at ${loc.building}, ${loc.room}.`,
        userId: assetMgr.id,
        userName: assetMgr.name,
        locationName: `${loc.building}, ${loc.room}`,
      });
    }

    // If Under Maintenance, create Maintenance Request & Records
    if (cfg.status === 'UNDER_MAINTENANCE') {
      const [mReq] = await db
        .insert(maintenanceRequests)
        .values({
          maintenanceId: `MR-2026-${1000 + i}`,
          assetId: createdAsset.id,
          reportedById: assignedUser ? assignedUser.id : adminUser.id,
          maintenanceType: 'CORRECTIVE',
          issue: 'Thermal overheating under compute load and intermittent display flicker',
          priority: 'HIGH',
          description: 'Asset shuts down automatically after 20 minutes of simulation workload.',
          technicianId: technicianUser.id,
          status: 'IN_PROGRESS',
          createdDate: '2026-03-10',
          cost: '4500.00',
          partsReplaced: 'Copper heat-pipe heatsink and thermal paste',
          remarks: 'Dispatched to Campus Tech Center workshop B-04',
        })
        .returning();

      await db.insert(lifecycleEvents).values({
        assetId: createdAsset.id,
        eventType: 'MAINTENANCE_REQUESTED',
        title: 'Maintenance Ticket Raised',
        description: `Work order ${mReq.maintenanceId} assigned to ${technicianUser.name} for thermal inspection.`,
        userId: technicianUser.id,
        userName: technicianUser.name,
        locationName: 'Campus Tech Center B-04',
        cost: '4500.00',
      });
    }

    // If Damaged
    if (cfg.status === 'DAMAGED') {
      await db.insert(lifecycleEvents).values({
        assetId: createdAsset.id,
        eventType: 'STATUS_CHANGED',
        title: 'Asset Reported Damaged',
        description: 'Motherboard voltage surge burnout reported during lab storm. Awaiting repair appraisal.',
        userId: adminUser.id,
        userName: adminUser.name,
        locationName: `${loc.building}, ${loc.room}`,
      });
    }

    // If Retired / Disposed, add retirement records
    if (cfg.status === 'RETIRED' || cfg.status === 'DISPOSED' || cfg.status === 'RETIREMENT_PENDING') {
      await db.insert(retirements).values({
        assetId: createdAsset.id,
        reason: 'Beyond economical repair and reached 5-year college lifecycle end',
        requestedById: assetMgr.id,
        approvedById: adminUser.id,
        status: cfg.status === 'DISPOSED' ? 'DISPOSED' : cfg.status === 'RETIRED' ? 'RETIRED' : 'RETIREMENT_REQUESTED',
        finalCondition: cfg.cond,
        disposalMethod: cfg.status === 'DISPOSED' ? 'Certified E-waste Recycler (Greentech Solutions)' : null,
        disposalValue: cfg.status === 'DISPOSED' ? '3500.00' : '0.00',
        retirementDate: '2026-02-15',
        remarks: 'Condemnation committee approved asset write-off.',
      });

      await db.insert(lifecycleEvents).values({
        assetId: createdAsset.id,
        eventType: cfg.status === 'DISPOSED' ? 'DISPOSED' : 'RETIRED',
        title: cfg.status === 'DISPOSED' ? 'Asset Disposed & Scrapped' : 'Asset Decommissioned & Retired',
        description: cfg.status === 'DISPOSED' ? 'Handed to certified e-waste vendor. Certificate of destruction archived.' : 'Marked for formal retirement by committee.',
        userId: adminUser.id,
        userName: adminUser.name,
        locationName: 'Central Salvage Depot',
      });
    }
  }

  // 9. Sample Transfer Records
  const assetForTransfer = 1; // BMSIT-CSE-LAP-001
  await db.insert(transfers).values([
    {
      assetId: assetForTransfer,
      fromDepartmentId: insertedDepts[0].id,
      toDepartmentId: insertedDepts[1].id,
      fromLocationId: insertedLocs[1].id,
      toLocationId: insertedLocs[2].id,
      requestedById: insertedUsers[9].id, // HOD CSE
      approvedById: adminUser.id,
      reason: 'Temporary reallocation for inter-departmental autonomous vehicle hackathon',
      status: 'APPROVED',
      transferDate: '2026-03-05',
      remarks: 'Sanctioned by Dean ICT.',
    },
  ]);

  // 10. Initial Audit Logs
  await db.insert(auditLogs).values([
    {
      userId: adminUser.id,
      userName: adminUser.name,
      userRole: adminUser.role,
      action: 'SYSTEM_BOOTSTRAP',
      entity: 'MASTER_DATA',
      entityId: 'SCALMS-INIT',
      oldValue: null,
      newValue: 'Initial Campus Asset Registry Provisioned with 50 Assets & 5 Departments',
      ipAddress: '172.16.0.10',
    },
    {
      userId: procOfficer.id,
      userName: procOfficer.name,
      userRole: procOfficer.role,
      action: 'PROCUREMENT_CREATED',
      entity: 'PROCUREMENT',
      entityId: 'PO-2025-00101',
      oldValue: 'Draft',
      newValue: 'Completed - Total INR 14,50,000.00',
      ipAddress: '172.16.1.45',
    },
    {
      userId: assetMgr.id,
      userName: assetMgr.name,
      userRole: assetMgr.role,
      action: 'ASSET_ALLOCATED',
      entity: 'ASSET',
      entityId: 'BMSIT-CSE-LAP-001',
      oldValue: 'AVAILABLE',
      newValue: 'ALLOCATED (Custodian: Prof. Aditya Kashyap)',
      ipAddress: '172.16.1.18',
    },
  ]);

  // 11. Initial Notifications
  await db.insert(notifications).values([
    {
      userId: adminUser.id,
      role: 'SUPER_ADMIN',
      title: 'New Inter-Department Transfer Requested',
      message: 'HOD ECE requested transfer of BMSIT-ECE-LAP-005 to CSE Lab 102.',
      type: 'INFO',
      isRead: 0,
    },
    {
      userId: technicianUser.id,
      role: 'TECHNICIAN',
      title: 'High Priority Work Order Assigned',
      message: 'High priority ticket MR-2026-1007 assigned for workstation thermal overhaul.',
      type: 'WARNING',
      isRead: 0,
    },
    {
      userId: adminUser.id,
      role: 'SUPER_ADMIN',
      title: 'Warranty & AMC Renewal Approaching',
      message: 'Physical assets AMC contract window opens for academic year 2026-27.',
      type: 'ALERT',
      isRead: 0,
    },
  ]);

  // 12. Initial Documents
  await db.insert(documents).values([
    {
      entityType: 'PROCUREMENT',
      entityId: 1,
      title: 'Dell Technologies Tax Invoice PO-2025-00101.pdf',
      fileType: 'application/pdf',
      fileData: 'https://scalms.bmsit.ac.in/invoices/PO-2025-00101-Dell.pdf',
      fileSize: 458200,
      uploadedById: adminUser.id,
    },
    {
      entityType: 'PROCUREMENT',
      entityId: 2,
      title: 'Cisco Systems Commercial Invoice CISCO-NET-2025.pdf',
      fileType: 'application/pdf',
      fileData: 'https://scalms.bmsit.ac.in/invoices/PO-2025-00102-Cisco.pdf',
      fileSize: 312400,
      uploadedById: adminUser.id,
    },
  ]);

  console.log('✅ SCALMS Database successfully seeded with 50 assets, 5 depts, 10 locations, users, and lifecycle timeline.');
}
