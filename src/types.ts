export type UserRole =
  | 'SUPER_ADMIN'
  | 'PROCUREMENT_OFFICER'
  | 'ASSET_MANAGER'
  | 'TECHNICIAN'
  | 'DEPARTMENT_HEAD'
  | 'STAFF';

export type AssetStatus =
  | 'PROCURED'
  | 'REGISTERED'
  | 'AVAILABLE'
  | 'ALLOCATED'
  | 'UNDER_MAINTENANCE'
  | 'TRANSFER_PENDING'
  | 'LOST'
  | 'DAMAGED'
  | 'RETIREMENT_PENDING'
  | 'RETIRED'
  | 'DISPOSED';

export type AssetCondition = 'NEW' | 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';

export type ProcurementStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'ORDERED'
  | 'RECEIVED'
  | 'REGISTERED'
  | 'COMPLETED';

export type TransferStatus = 'REQUESTED' | 'APPROVED' | 'COMPLETED' | 'REJECTED';

export type MaintenanceStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_PARTS'
  | 'RESOLVED'
  | 'CLOSED';

export type MaintenancePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MaintenanceType = 'PREVENTIVE' | 'CORRECTIVE' | 'EMERGENCY';

export type RetirementStatus =
  | 'RETIREMENT_REQUESTED'
  | 'INSPECTION'
  | 'APPROVED'
  | 'RETIRED'
  | 'DISPOSED';

export interface User {
  id: number;
  uid?: string | null;
  email: string;
  name: string;
  role: UserRole;
  departmentId?: number | null;
  departmentName?: string;
  designation?: string | null;
  phone?: string | null;
}

export interface Department {
  id: number;
  name: string;
  description?: string | null;
  head?: string | null;
}

export interface Location {
  id: number;
  building: string;
  floor: string;
  room: string;
  description?: string | null;
}

export interface Category {
  id: number;
  name: string;
  description?: string | null;
}

export interface Vendor {
  id: number;
  name: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  taxGstInfo?: string | null;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface Procurement {
  id: number;
  purchaseId: string;
  poNumber: string;
  vendorId: number;
  vendorName?: string;
  departmentId: number;
  departmentName?: string;
  purchaseDate: string;
  totalAmount: string;
  invoiceNumber?: string | null;
  invoiceDocumentUrl?: string | null;
  warrantyPeriodMonths?: number;
  status: ProcurementStatus;
  remarks?: string | null;
  createdById?: number | null;
}

export interface Asset {
  id: number;
  assetId: string;
  assetTag: string;
  serialNumber: string;
  categoryId: number;
  categoryName?: string;
  manufacturer: string;
  model: string;
  procurementId?: number | null;
  purchaseDate: string;
  purchaseCost: string;
  warrantyStart?: string | null;
  warrantyEnd?: string | null;
  amcStart?: string | null;
  amcEnd?: string | null;
  departmentId: number;
  departmentName?: string;
  locationId: number;
  locationName?: string;
  assignedUserId?: number | null;
  assignedUserName?: string;
  condition: AssetCondition;
  status: AssetStatus;
  description?: string | null;
  qrCodeUrl?: string | null;
}

export interface Allocation {
  id: number;
  assetId: number;
  userId?: number | null;
  departmentId: number;
  locationId: number;
  allocationDate: string;
  expectedReturnDate?: string | null;
  returnedDate?: string | null;
  status: 'ACTIVE' | 'RETURNED';
  allocatedById: number;
  notes?: string | null;
}

export interface Transfer {
  id: number;
  assetId: number;
  assetTag?: string;
  assetModel?: string;
  fromDepartmentId: number;
  fromDepartmentName?: string;
  toDepartmentId: number;
  toDepartmentName?: string;
  fromLocationId: number;
  fromLocationName?: string;
  toLocationId: number;
  toLocationName?: string;
  requestedById: number;
  requestedByName?: string;
  approvedById?: number | null;
  approvedByName?: string;
  reason: string;
  status: TransferStatus;
  transferDate?: string | null;
  remarks?: string | null;
}

export interface MaintenanceRequest {
  id: number;
  maintenanceId: string;
  assetId: number;
  assetTag?: string;
  assetModel?: string;
  reportedById: number;
  reportedByName?: string;
  maintenanceType: MaintenanceType;
  issue: string;
  priority: MaintenancePriority;
  description?: string | null;
  technicianId?: number | null;
  technicianName?: string;
  status: MaintenanceStatus;
  createdDate: string;
  completedDate?: string | null;
  cost?: string | null;
  partsReplaced?: string | null;
  resolution?: string | null;
  remarks?: string | null;
}

export interface Retirement {
  id: number;
  assetId: number;
  assetTag?: string;
  assetModel?: string;
  reason: string;
  requestedById: number;
  requestedByName?: string;
  approvedById?: number | null;
  approvedByName?: string;
  status: RetirementStatus;
  finalCondition?: string | null;
  disposalMethod?: string | null;
  disposalValue?: string | null;
  disposalDocumentUrl?: string | null;
  retirementDate?: string | null;
  remarks?: string | null;
}

export interface LifecycleEvent {
  id: number;
  assetId: number;
  eventType: string;
  title: string;
  description: string;
  userId?: number | null;
  userName?: string | null;
  locationName?: string | null;
  cost?: string | null;
  eventDate: string;
  metadata?: string | null;
}

export interface AuditLog {
  id: number;
  userId?: number | null;
  userName: string;
  userRole?: string | null;
  action: string;
  entity: string;
  entityId: string;
  oldValue?: string | null;
  newValue?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}
