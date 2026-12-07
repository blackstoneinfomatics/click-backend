// src/common/audit-log/audit-log.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { AuditStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../infrastructure/database/prisma.service';
import { CreateAuditLogInput } from './audit-log.interface';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  private readonly sensitiveKeys = [
    'password',
    'newpassword',
    'currentpassword',
    'confirmpassword',
    'token',
    'accesstoken',
    'refreshtoken',
    'resettoken',
    'authorization',
    'secret',
    'clientsecret',
    'otp',
    'cookie',
    'apikey',
    'credential',
  ];

  constructor(private readonly prisma: PrismaService) {}

  async create(input: CreateAuditLogInput) {
    try {
      return await this.prisma.adminAuditLog.create({
        data: {
          adminId: input.adminId,

          module: input.module,
          entity: input.entity,
          entityId: input.entityId,

          action: input.action,
          status: input.status ?? AuditStatus.SUCCESS,

          oldValues: this.toJson(input.oldValues),
          newValues: this.toJson(input.newValues),

          description: input.description,

          ipAddress: input.ipAddress,
          userAgent: input.userAgent,
        },
      });
    } catch (error) {
      this.logger.error(
        'Failed to create admin audit log',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }

  private toJson(value: unknown):
    | Prisma.InputJsonValue
    | Prisma.NullableJsonNullValueInput
    | undefined {
    if (value === undefined) {
      return undefined;
    }

    if (value === null) {
      return Prisma.JsonNull;
    }

    return this.sanitize(value) as Prisma.InputJsonValue;
  }

  private sanitize(value: unknown, depth = 0): unknown {
    if (depth > 10) {
      return '[MAX_DEPTH_REACHED]';
    }

    if (value === null || value === undefined) {
      return value;
    }

    if (value instanceof Date) {
      return value.toISOString();
    }

    if (typeof value === 'bigint') {
      return value.toString();
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item, depth + 1));
    }

    if (typeof value === 'object') {
      const result: Record<string, unknown> = {};

      for (const [key, item] of Object.entries(value)) {
        const normalizedKey = key.toLowerCase().replace(/[-_\s]/g, '');

        if (
          this.sensitiveKeys.some((sensitiveKey) =>
            normalizedKey.includes(sensitiveKey),
          )
        ) {
          result[key] = '[REDACTED]';
          continue;
        }

        result[key] = this.sanitize(item, depth + 1);
      }

      return result;
    }

    if (typeof value === 'string' && value.length > 5000) {
      return `${value.substring(0, 5000)}...[TRUNCATED]`;
    }

    return value;
  }
}