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

import { ApiTags } from '@nestjs/swagger';
import { AuditAction } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';

import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

import { Roles } from '../../../auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '../../../auth/jwt/interfaces/jwtclaims.interface';

import { CreateVehicleDocumentTypeDto } from '../../dto/vehicle-document-type/create-vehicle-document-type.dto';
import { GetVehicleDocumentTypesDto } from '../../dto/vehicle-document-type/get-vehicle-document-types.dto';
import { UpdateVehicleDocumentTypeDto } from '../../dto/vehicle-document-type/update-vehicle-document-type.dto';
import { UpdateVehicleDocumentTypeStatusDto } from '../../dto/vehicle-document-type/update-vehicle-document-type-status.dto';

import { VehicleDocumentTypeService } from '../../services/vehicle-document-type.service';

@ApiTags('Admin Vehicle Document Types')
@Controller({
  path: 'admin/vehicles/document-types',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleDocumentTypeController {
  constructor(
    private readonly vehicleDocumentTypeService: VehicleDocumentTypeService,
  ) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_DOCUMENT_TYPE',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Vehicle document type created successfully.')
  async create(
    @Body() dto: CreateVehicleDocumentTypeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleDocumentTypeService.create(dto, user.sub);
  }

  @Get()
  @ResponseMessage('Vehicle document types retrieved successfully.')
  async findAll(
    @Query() query: GetVehicleDocumentTypesDto,
  ) {
    return this.vehicleDocumentTypeService.findAll(query);
  }

  @Get(':id')
  @ResponseMessage('Vehicle document type retrieved successfully.')
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.vehicleDocumentTypeService.findById(id);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_DOCUMENT_TYPE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle document type updated successfully.')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDocumentTypeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleDocumentTypeService.update(
      id,
      dto,
      user.sub,
    );
  }

  @Patch(':id/status')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_DOCUMENT_TYPE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle document type status updated successfully.')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDocumentTypeStatusDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleDocumentTypeService.updateStatus(
      id,
      dto,
      user.sub,
    );
  }

  @Delete(':id')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_DOCUMENT_TYPE',
    action: AuditAction.DELETE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle document type deleted successfully.')
  async softDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleDocumentTypeService.softDelete(
      id,
      user.sub,
    );
  }
}