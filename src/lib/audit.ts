import { db } from '../db/index.ts';
import { auditLogs, lifecycleEvents, notifications } from '../db/schema.ts';

export interface AuditParams {
  userId?: number;
  userName?: string;
  userRole?: string;
  action: string;
  entity: string;
  entityId: string;
  oldValue?: string | null;
  newValue?: string | null;
  ipAddress?: string | null;
}

export async function logAudit(params: AuditParams) {
  try {
    await db.insert(auditLogs).values({
      userId: params.userId,
      userName: params.userName || 'System',
      userRole: params.userRole,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      oldValue: params.oldValue,
      newValue: params.newValue,
      ipAddress: params.ipAddress,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

export interface LifecycleEventParams {
  assetId: number;
  eventType: string;
  title: string;
  description: string;
  userId?: number;
  userName?: string;
  locationName?: string;
  cost?: string | null;
  metadata?: any;
}

export async function recordLifecycleEvent(params: LifecycleEventParams) {
  try {
    await db.insert(lifecycleEvents).values({
      assetId: params.assetId,
      eventType: params.eventType,
      title: params.title,
      description: params.description,
      userId: params.userId,
      userName: params.userName,
      locationName: params.locationName,
      cost: params.cost,
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    });
  } catch (err) {
    console.error('Failed to record lifecycle event:', err);
  }
}

export async function createNotification(
  title: string,
  message: string,
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ALERT' = 'INFO',
  userId?: number,
  role?: string
) {
  try {
    await db.insert(notifications).values({
      title,
      message,
      type,
      userId,
      role,
      isRead: 0,
    });
  } catch (err) {
    console.error('Failed to create notification:', err);
  }
}
