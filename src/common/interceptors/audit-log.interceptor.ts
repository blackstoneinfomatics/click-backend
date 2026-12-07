// src/common/interceptors/audit-log.interceptor.ts

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import { AuditStatus } from '@prisma/client';

import {
  catchError,
  concatMap,
  from,
  map,
  Observable,
  throwError,
} from 'rxjs';

import {
  AUDIT_LOG_KEY,
  AuditLogOptions,
} from '../decorators/audit-log.decorator';

import { AuditLogService } from '../audit-log/audit-log.service';

@Injectable()
export class AuditLogInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditLogInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly auditLogService: AuditLogService,
  ) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    const auditOptions =
      this.reflector.getAllAndOverride<AuditLogOptions>(AUDIT_LOG_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);

    if (!auditOptions) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();

    const adminId =
      request.user?.id ??
      request.user?.sub ??
      request.user?.userId;

    if (
      typeof adminId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        adminId,
      )
    ) {
      this.logger.warn(
        `Audit skipped: valid administrator UUID not found for ${request.method} ${request.url}`,
      );

      return next.handle();
    }

    const entityId = request.params?.id;

    const commonData = {
      adminId,
      module: auditOptions.module,
      entity: auditOptions.entity,
      action: auditOptions.action,
      newValues: request.body,
      ipAddress:
        request.ip ??
        request.socket?.remoteAddress,
      userAgent: request.headers?.['user-agent'],
      description: `${request.method} ${request.route?.path ?? request.url}`,
    };

    return next.handle().pipe(
      concatMap((response) => {
        const responseEntityId =
          entityId ??
          response?.id ??
          response?.data?.id;

        return from(
          this.writeAudit({
            ...commonData,
            entityId: responseEntityId
              ? String(responseEntityId).slice(0, 100)
              : undefined,
            status: AuditStatus.SUCCESS,
          }),
        ).pipe(map(() => response));
      }),

      catchError((error: unknown) => {
        const statusCode =
          typeof error === 'object' &&
          error !== null &&
          'status' in error
            ? (error as { status?: number }).status
            : undefined;

        return from(
          this.writeAudit({
            ...commonData,
            entityId: entityId
              ? String(entityId).slice(0, 100)
              : undefined,
            status: AuditStatus.FAILURE,
            description: `${commonData.description} failed${
              statusCode ? ` (HTTP ${statusCode})` : ''
            }`,
          }),
        ).pipe(
          concatMap(() => throwError(() => error)),
        );
      }),
    );
  }

  private async writeAudit(data: Parameters<AuditLogService['create']>[0]) {
    try {
      await this.auditLogService.create(data);
    } catch (error) {
      this.logger.error(
        'Unable to persist audit log',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}