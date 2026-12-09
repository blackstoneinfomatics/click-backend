import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { ServiceAreaOperatingHoursService } from '../services/service-area-operating-hours.service';
import { UpdateServiceAreaOperatingHoursDto } from '../dto/update-service-area-operating-hours.dto';

import { Roles } from '../../auth/decorators/roles.decorator';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ROLES } from '@/common/constants/roles.constants';
import { AuditAction } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Service Area Operating Hours')
@Controller({
  path: 'service-areas',
  version: '1',
})
export class ServiceAreaOperatingHoursController {
  constructor(
    private readonly operatingHoursService: ServiceAreaOperatingHoursService,
  ) {}

  @Put(':id/operating-hours')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA_OPERATING_HOURS',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area operating hours updated successfully.')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceAreaOperatingHoursDto,
  ) {
    return this.operatingHoursService.update(id, dto);
  }

  @Get(':id/operating-hours')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  // @AuditLog({
  //   module: 'SERVICE_AREA_MANAGEMENT',
  //   entity: 'SERVICE_AREA_OPERATING_HOURS',
  //   action: AuditAction.READ,
  // })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area operating hours retrieved successfully.')
  async findAll(@Param('id', ParseUUIDPipe) id: string) {
    return this.operatingHoursService.findAll(id);
  }
}
