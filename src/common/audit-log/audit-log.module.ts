// src/common/audit-log/audit-log.module.ts

import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';

import { AuditLogService } from './audit-log.service';
import { AuditLogInterceptor } from '../interceptors/audit-log.interceptor';

@Module({
  providers: [
    AuditLogService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditLogInterceptor,
    },
  ],
  exports: [AuditLogService],
})
export class AuditLogModule {}