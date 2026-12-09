import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { ServiceAreaOverrideService } from '../services/service-area-override.service';
import { CreateServiceAreaOverrideDto } from '../dto/create-service-area-override.dto';

import { Roles } from '../../auth/decorators/roles.decorator';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ROLES } from '@/common/constants/roles.constants';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { AuditAction } from '@prisma/client';
import type { JwtVerifyClaims } from '@/modules/auth/jwt/interfaces/jwtclaims.interface';
import { ApiTags } from '@nestjs/swagger';
import { ListServiceAreaOverridesDto } from '../dto/list-service-area-overrides.dto';
import { UpdateServiceAreaOverrideDto } from '../dto/update-service-area-override.dto';

@ApiTags('Service Area Overrides')
@Controller({
  path: 'admin/service-areas/:id/overrides',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class ServiceAreaOverrideController {
  constructor(private readonly overrideService: ServiceAreaOverrideService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ResponseMessage('Service area override created successfully.')
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA_OVERRIDE',
    action: AuditAction.CREATE,
  })
  async create(
    @Param('id', ParseUUIDPipe) serviceAreaId: string,
    @Body() dto: CreateServiceAreaOverrideDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.overrideService.create(serviceAreaId, dto, user.sub);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ResponseMessage('Service area overrides retrieved successfully.')
  // @AuditLog({
  //   module: 'SERVICE_AREA_MANAGEMENT',
  //   entity: 'SERVICE_AREA_OVERRIDE',
  //   action: AuditAction.READ,
  // })
  async findAll(
    @Param('id', ParseUUIDPipe) serviceAreaId: string,
    @Query() query: ListServiceAreaOverridesDto,
  ) {
    return this.overrideService.findAll(serviceAreaId, query);
  }

  @Get(':overrideId')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ResponseMessage('Service area override retrieved successfully.')
  // @AuditLog({
  //   module: 'SERVICE_AREA_MANAGEMENT',
  //   entity: 'SERVICE_AREA_OVERRIDE',
  //   action: AuditAction.READ,
  // })
  async findOne(
    @Param('id', ParseUUIDPipe) serviceAreaId: string,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
  ) {
    return this.overrideService.findOne(serviceAreaId, overrideId);
  }

  @Patch(':overrideId')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ResponseMessage('Service area override updated successfully.')
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA_OVERRIDE',
    action: AuditAction.UPDATE,
  })
  async update(
    @Param('id', ParseUUIDPipe) serviceAreaId: string,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
    @Body() dto: UpdateServiceAreaOverrideDto,
  ) {
    return this.overrideService.update(serviceAreaId, overrideId, dto);
  }

  @Delete(':overrideId')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA_OVERRIDE',
    action: AuditAction.DELETE,
  })
  @ResponseMessage('Service area override deleted successfully.')
  async remove(
    @Param('id', ParseUUIDPipe) serviceAreaId: string,
    @Param('overrideId', ParseUUIDPipe) overrideId: string,
  ) {
    return this.overrideService.remove(serviceAreaId, overrideId);
  }
}
