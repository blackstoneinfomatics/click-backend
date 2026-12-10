import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { AuditAction } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';

import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

import { Roles } from '../../../auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '../../../auth/jwt/interfaces/jwtclaims.interface';

import { VehicleTypeService } from '../../services/vehicle-type.service';

import { CreateVehicleTypeDto } from '../../dto/vehicle-type/create-vehicle-type.dto';
import { GetVehicleTypesDto } from '../../dto/vehicle-type/get-vehicle-types.dto';
import { UpdateVehicleTypeDto } from '../../dto/vehicle-type/update-vehicle-type.dto';
import { UpdateVehicleTypeStatusDto } from '../../dto/vehicle-type/update-vehicle-type-status.dto';

@ApiTags('Admin Vehicle Types')
@Controller({
  path: 'admin/vehicles/types',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleTypeController {
  constructor(private readonly vehicleTypeService: VehicleTypeService) {}

  // 1. CREATE
  @Post()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_TYPE',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Vehicle type created successfully.')
  @ApiOperation({ summary: 'Create vehicle type' })
  async create(
    @Body() dto: CreateVehicleTypeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleTypeService.create(dto, user.sub);
  }

  // 2. GET ALL
  @Get()
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle types retrieved successfully.')
  @ApiOperation({
    summary: 'Get all vehicle types with pagination and filters',
  })
  async findAll(@Query() query: GetVehicleTypesDto) {
    return this.vehicleTypeService.findAll(query);
  }

  // 3. GET BY ID
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle type retrieved successfully.')
  @ApiOperation({ summary: 'Get vehicle type by ID' })
  @ApiParam({ name: 'id', type: String })
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.vehicleTypeService.findById(id);
  }

  // 4. UPDATE
  @Patch(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_TYPE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle type updated successfully.')
  @ApiOperation({ summary: 'Update vehicle type' })
  @ApiParam({ name: 'id', type: String })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleTypeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleTypeService.update(id, dto, user.sub);
  }

  // 5. UPDATE STATUS
  @Patch(':id/status')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_TYPE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle type status updated successfully.')
  @ApiOperation({
    summary: 'Activate or deactivate vehicle type',
  })
  @ApiParam({ name: 'id', type: String })
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleTypeStatusDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleTypeService.updateStatus(id, dto, user.sub);
  }
}
