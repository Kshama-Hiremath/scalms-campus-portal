// src/db/schema.ts
import { relations } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  numeric,
} from 'drizzle-orm/pg-core';

// Roles
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(), // SUPER_ADMIN, PROCUREMENT_OFFICER, ASSET_MANAGER, TECHNICIAN, DEPARTMENT_HEAD, STAFF
  description: text('description'),
});

// Departments
export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  head: text('head'), // Head of department name or email
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Locations
export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  building: text('building').notNull(),
  floor: text('floor').notNull(),
  room: text('room').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Categories
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Vendors
export const vendors = pgTable('vendors', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  taxGstInfo: text('tax_gst_info'),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, INACTIVE
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Users
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').unique(), // Firebase Auth UID if logged in via Google
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  role: text('role').notNull().default('STAFF'), // SUPER_ADMIN, PROCUREMENT_OFFICER, ASSET_MANAGER, TECHNICIAN, DEPARTMENT_HEAD, STAFF
  departmentId: integer('department_id').references(() => departments.id),
  designation: text('designation'),
  phone: text('phone'),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, INACTIVE
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Procurements
// Status: REQUESTED → APPROVED → ORDERED → RECEIVED → REGISTERED → COMPLETED
export const procurements = pgTable('procurements', {
  id: serial('id').primaryKey(),
  purchaseId: text('purchase_id').notNull().unique(), // e.g. PO-2026-001
  poNumber: text('po_number').notNull(),
  vendorId: integer('vendor_id').references(() => vendors.id).notNull(),
  departmentId: integer('department_id').references(() => departments.id).notNull(),
  purchaseDate: text('purchase_date').notNull(),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  invoiceNumber: text('invoice_number'),
  invoiceDocumentUrl: text('invoice_document_url'), // File path or base64 data
  warrantyPeriodMonths: integer('warranty_period_months').default(12),
  status: text('status').notNull().default('REQUESTED'), // REQUESTED, APPROVED, ORDERED, RECEIVED, REGISTERED, COMPLETED
  remarks: text('remarks'),
  createdById: integer('created_by_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Assets
// Status: PROCURED, REGISTERED, AVAILABLE, ALLOCATED, UNDER_MAINTENANCE, TRANSFER_PENDING, LOST, DAMAGED, RETIREMENT_PENDING, RETIRED, DISPOSED
export const assets = pgTable('assets', {
  id: serial('id').primaryKey(),
  assetId: text('asset_id').notNull().unique(), // e.g. BMSIT-IT-LAP-000245
  assetTag: text('asset_tag').notNull().unique(),
  serialNumber: text('serial_number').notNull(),
  categoryId: integer('category_id').references(() => categories.id).notNull(),
  manufacturer: text('manufacturer').notNull(),
  model: text('model').notNull(),
  procurementId: integer('procurement_id').references(() => procurements.id),
  purchaseDate: text('purchase_date').notNull(),
  purchaseCost: numeric('purchase_cost', { precision: 12, scale: 2 }).notNull(),
  warrantyStart: text('warranty_start'),
  warrantyEnd: text('warranty_end'),
  amcStart: text('amc_start'),
  amcEnd: text('amc_end'),
  departmentId: integer('department_id').references(() => departments.id).notNull(),
  locationId: integer('location_id').references(() => locations.id).notNull(),
  assignedUserId: integer('assigned_user_id').references(() => users.id),
  condition: text('condition').notNull().default('EXCELLENT'), // NEW, EXCELLENT, GOOD, FAIR, POOR, DAMAGED
  status: text('status').notNull().default('REGISTERED'), // PROCURED, REGISTERED, AVAILABLE, ALLOCATED, UNDER_MAINTENANCE, TRANSFER_PENDING, LOST, DAMAGED, RETIREMENT_PENDING, RETIRED, DISPOSED
  description: text('description'),
  qrCodeUrl: text('qr_code_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Allocations
export const allocations = pgTable('allocations', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id').references(() => assets.id).notNull(),
  userId: integer('user_id').references(() => users.id),
  departmentId: integer('department_id').references(() => departments.id).notNull(),
  locationId: integer('location_id').references(() => locations.id).notNull(),
  allocationDate: text('allocation_date').notNull(),
  expectedReturnDate: text('expected_return_date'),
  returnedDate: text('returned_date'),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, RETURNED
  allocatedById: integer('allocated_by_id').references(() => users.id).notNull(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Transfers
// Status: REQUESTED → APPROVED → COMPLETED / REJECTED
export const transfers = pgTable('transfers', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id').references(() => assets.id).notNull(),
  fromDepartmentId: integer('from_department_id').references(() => departments.id).notNull(),
  toDepartmentId: integer('to_department_id').references(() => departments.id).notNull(),
  fromLocationId: integer('from_location_id').references(() => locations.id).notNull(),
  toLocationId: integer('to_location_id').references(() => locations.id).notNull(),
  requestedById: integer('requested_by_id').references(() => users.id).notNull(),
  approvedById: integer('approved_by_id').references(() => users.id),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('REQUESTED'), // REQUESTED, APPROVED, COMPLETED, REJECTED
  transferDate: text('transfer_date'),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Maintenance Requests & Records
// Maintenance types: Preventive, Corrective, Emergency
// Request Status: OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_PARTS, RESOLVED, CLOSED
export const maintenanceRequests = pgTable('maintenance_requests', {
  id: serial('id').primaryKey(),
  maintenanceId: text('maintenance_id').notNull().unique(), // e.g. MR-2026-0001
  assetId: integer('asset_id').references(() => assets.id).notNull(),
  reportedById: integer('reported_by_id').references(() => users.id).notNull(),
  maintenanceType: text('maintenance_type').notNull().default('CORRECTIVE'), // PREVENTIVE, CORRECTIVE, EMERGENCY
  issue: text('issue').notNull(),
  priority: text('priority').notNull().default('MEDIUM'), // LOW, MEDIUM, HIGH, CRITICAL
  description: text('description'),
  technicianId: integer('technician_id').references(() => users.id),
  status: text('status').notNull().default('OPEN'), // OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_PARTS, RESOLVED, CLOSED
  createdDate: text('created_date').notNull(),
  completedDate: text('completed_date'),
  cost: numeric('cost', { precision: 10, scale: 2 }).default('0'),
  partsReplaced: text('parts_replaced'),
  resolution: text('resolution'),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Service Records (child log of maintenance)
export const maintenanceRecords = pgTable('maintenance_records', {
  id: serial('id').primaryKey(),
  maintenanceRequestId: integer('maintenance_request_id').references(() => maintenanceRequests.id).notNull(),
  technicianId: integer('technician_id').references(() => users.id).notNull(),
  actionTaken: text('action_taken').notNull(),
  partsUsed: text('parts_used'),
  cost: numeric('cost', { precision: 10, scale: 2 }).default('0'),
  loggedAt: timestamp('logged_at').defaultNow().notNull(),
});

// Retirements
// Status: RETIREMENT_REQUESTED → INSPECTION → APPROVED → RETIRED → DISPOSED
export const retirements = pgTable('retirements', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id').references(() => assets.id).notNull(),
  reason: text('reason').notNull(), // End of useful life, Beyond economical repair, Obsolete, Severely damaged, Replacement, Lost, Other
  requestedById: integer('requested_by_id').references(() => users.id).notNull(),
  approvedById: integer('approved_by_id').references(() => users.id),
  status: text('status').notNull().default('RETIREMENT_REQUESTED'), // RETIREMENT_REQUESTED, INSPECTION, APPROVED, RETIRED, DISPOSED
  finalCondition: text('final_condition'),
  disposalMethod: text('disposal_method'), // Auction, E-waste Recycler, Donation, Scrap, Buyback
  disposalValue: numeric('disposal_value', { precision: 10, scale: 2 }).default('0'),
  disposalDocumentUrl: text('disposal_document_url'),
  retirementDate: text('retirement_date'),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Lifecycle Events (Unified chronological timeline for every asset)
export const lifecycleEvents = pgTable('lifecycle_events', {
  id: serial('id').primaryKey(),
  assetId: integer('asset_id').references(() => assets.id).notNull(),
  eventType: text('event_type').notNull(), // PROCURED, REGISTERED, ALLOCATED, MAINTENANCE_REQUESTED, MAINTENANCE_RESOLVED, TRANSFERRED, RETIREMENT_REQUESTED, RETIRED, DISPOSED, STATUS_CHANGED, DEALLOCATED
  title: text('title').notNull(),
  description: text('description').notNull(),
  userId: integer('user_id').references(() => users.id),
  userName: text('user_name'),
  locationName: text('location_name'),
  cost: numeric('cost', { precision: 10, scale: 2 }),
  eventDate: timestamp('event_date').defaultNow().notNull(),
  metadata: text('metadata'), // JSON string for extra contextual details
});

// Audit Logs (Immutable history of user actions across system)
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  userName: text('user_name').notNull().default('System'),
  userRole: text('user_role'),
  action: text('action').notNull(), // e.g. ASSET_ALLOCATED, ASSET_CREATED, TRANSFER_APPROVED, etc.
  entity: text('entity').notNull(), // ASSET, PROCUREMENT, MAINTENANCE, TRANSFER, RETIREMENT, VENDOR, USER, MASTER_DATA
  entityId: text('entity_id').notNull(),
  oldValue: text('old_value'),
  newValue: text('new_value'),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Documents / Invoices
export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  entityType: text('entity_type').notNull(), // PROCUREMENT, ASSET, MAINTENANCE, RETIREMENT
  entityId: integer('entity_id').notNull(),
  title: text('title').notNull(),
  fileType: text('file_type').notNull(), // pdf, png, jpg, etc.
  fileData: text('file_data').notNull(), // base64 or storage url
  fileSize: integer('file_size'),
  uploadedById: integer('uploaded_by_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Notifications
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  role: text('role'), // If broadcast to specific role
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('INFO'), // INFO, WARNING, SUCCESS, ALERT
  isRead: integer('is_read').notNull().default(0), // 0 or 1
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const departmentsRelations = relations(departments, ({ many }) => ({
  assets: many(assets),
  users: many(users),
  procurements: many(procurements),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  assets: many(assets),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  assets: many(assets),
}));

export const vendorsRelations = relations(vendors, ({ many }) => ({
  procurements: many(procurements),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  department: one(departments, {
    fields: [users.departmentId],
    references: [departments.id],
  }),
  assignedAssets: many(assets),
  allocations: many(allocations),
  maintenanceReported: many(maintenanceRequests, { relationName: 'reportedBy' }),
  maintenanceAssigned: many(maintenanceRequests, { relationName: 'assignedTechnician' }),
}));

export const procurementsRelations = relations(procurements, ({ one, many }) => ({
  vendor: one(vendors, {
    fields: [procurements.vendorId],
    references: [vendors.id],
  }),
  department: one(departments, {
    fields: [procurements.departmentId],
    references: [departments.id],
  }),
  createdBy: one(users, {
    fields: [procurements.createdById],
    references: [users.id],
  }),
  assets: many(assets),
}));

export const assetsRelations = relations(assets, ({ one, many }) => ({
  category: one(categories, {
    fields: [assets.categoryId],
    references: [categories.id],
  }),
  department: one(departments, {
    fields: [assets.departmentId],
    references: [departments.id],
  }),
  location: one(locations, {
    fields: [assets.locationId],
    references: [locations.id],
  }),
  assignedUser: one(users, {
    fields: [assets.assignedUserId],
    references: [users.id],
  }),
  procurement: one(procurements, {
    fields: [assets.procurementId],
    references: [procurements.id],
  }),
  allocations: many(allocations),
  transfers: many(transfers),
  maintenanceRequests: many(maintenanceRequests),
  lifecycleEvents: many(lifecycleEvents),
}));

export const allocationsRelations = relations(allocations, ({ one }) => ({
  asset: one(assets, {
    fields: [allocations.assetId],
    references: [assets.id],
  }),
  user: one(users, {
    fields: [allocations.userId],
    references: [users.id],
  }),
  department: one(departments, {
    fields: [allocations.departmentId],
    references: [departments.id],
  }),
  location: one(locations, {
    fields: [allocations.locationId],
    references: [locations.id],
  }),
  allocatedBy: one(users, {
    fields: [allocations.allocatedById],
    references: [users.id],
  }),
}));

export const transfersRelations = relations(transfers, ({ one }) => ({
  asset: one(assets, {
    fields: [transfers.assetId],
    references: [assets.id],
  }),
  fromDepartment: one(departments, {
    fields: [transfers.fromDepartmentId],
    references: [departments.id],
  }),
  toDepartment: one(departments, {
    fields: [transfers.toDepartmentId],
    references: [departments.id],
  }),
  fromLocation: one(locations, {
    fields: [transfers.fromLocationId],
    references: [locations.id],
  }),
  toLocation: one(locations, {
    fields: [transfers.toLocationId],
    references: [locations.id],
  }),
  requestedBy: one(users, {
    fields: [transfers.requestedById],
    references: [users.id],
  }),
  approvedBy: one(users, {
    fields: [transfers.approvedById],
    references: [users.id],
  }),
}));

export const maintenanceRequestsRelations = relations(maintenanceRequests, ({ one, many }) => ({
  asset: one(assets, {
    fields: [maintenanceRequests.assetId],
    references: [assets.id],
  }),
  reportedBy: one(users, {
    fields: [maintenanceRequests.reportedById],
    references: [users.id],
    relationName: 'reportedBy',
  }),
  technician: one(users, {
    fields: [maintenanceRequests.technicianId],
    references: [users.id],
    relationName: 'assignedTechnician',
  }),
  records: many(maintenanceRecords),
}));

export const retirementsRelations = relations(retirements, ({ one }) => ({
  asset: one(assets, {
    fields: [retirements.assetId],
    references: [assets.id],
  }),
  requestedBy: one(users, {
    fields: [retirements.requestedById],
    references: [users.id],
  }),
  approvedBy: one(users, {
    fields: [retirements.approvedById],
    references: [users.id],
  }),
}));

export const lifecycleEventsRelations = relations(lifecycleEvents, ({ one }) => ({
  asset: one(assets, {
    fields: [lifecycleEvents.assetId],
    references: [assets.id],
  }),
  user: one(users, {
    fields: [lifecycleEvents.userId],
    references: [users.id],
  }),
}));
