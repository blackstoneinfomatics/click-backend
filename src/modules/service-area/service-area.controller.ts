import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ServiceAreaService } from './service-area.service';
import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Throttle } from '@nestjs/throttler';
import { AuditAction } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '../auth/jwt/interfaces/jwtclaims.interface';
import { CreateServiceAreaDto } from './dto/create-service-area.dto';

@Controller({
  path: 'service-areas',
  version: '1',
})
export class ServiceAreaController {
  constructor(private readonly serviceAreaService: ServiceAreaService) {}

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Service area created successfully.')
  async create(
    @Body() dto: CreateServiceAreaDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.serviceAreaService.create(dto, user.sub);
  }
}
