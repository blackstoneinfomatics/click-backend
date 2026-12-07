// src/common/audit-log/audit-log.interface.ts

import { AuditAction, AuditStatus } from '@prisma/client';

export interface CreateAuditLogInput {
  adminId: string;

  module: string;
  entity: string;
  entityId?: string;

  action: AuditAction;
  status?: AuditStatus;

  oldValues?: unknown;
  newValues?: unknown;

  description?: string;

  ipAddress?: string;
  userAgent?: string;
}