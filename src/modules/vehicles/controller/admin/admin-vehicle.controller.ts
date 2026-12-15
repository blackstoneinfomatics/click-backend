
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

import { CreateAdminVehicleDto } from '../../dto/admin-vehicle/create-admin-vehicle.dto';
import { GetAdminVehiclesDto } from '../../dto/admin-vehicle/get-admin-vehicles.dto';
import { UpdateAdminVehicleDto } from '../../dto/admin-vehicle/update-admin-vehicle.dto';
import { UpdateVehicleApprovalDto } from '../../dto/admin-vehicle/update-vehicle-approval.dto';
import { UpdateAdminVehicleStatusDto } from '../../dto/admin-vehicle/update-admin-vehicle-status.dto';

import { VehicleService } from '../../services/vehicle.service';

@ApiTags('Admin Vehicles')
@Controller({
  path: 'admin/vehicles',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleController {
  constructor(
    private readonly vehicleService: VehicleService,
  ) {}

  // --------------------------------------------------
  // CREATE COMPANY VEHICLE
  // --------------------------------------------------

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Vehicle registered successfully.')
  async create(
    @Body() dto: CreateAdminVehicleDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.createAdminVehicle(
      dto,
      user.sub,
    );
  }

  // --------------------------------------------------
  // GET ALL VEHICLES
  // --------------------------------------------------

  @Get()
  @ResponseMessage('Vehicles retrieved successfully.')
  async findAll(
    @Query() query: GetAdminVehiclesDto,
  ) {
    return this.vehicleService.findAllAdminVehicles(query);
  }

  // --------------------------------------------------
  // GET VEHICLE BY ID
  // --------------------------------------------------

  @Get(':vehicleId')
  @ResponseMessage('Vehicle retrieved successfully.')
  async findById(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
  ) {
    return this.vehicleService.findAdminVehicleById(vehicleId);
  }

  // --------------------------------------------------
  // UPDATE VEHICLE
  // --------------------------------------------------

  @Patch(':vehicleId')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle updated successfully.')
  async update(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: UpdateAdminVehicleDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.updateAdminVehicle(
      vehicleId,
      dto,
      user.sub,
    );
  }

  // --------------------------------------------------
  // APPROVE / REJECT DRIVER VEHICLE
  // --------------------------------------------------

  @Patch(':vehicleId/approval')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle approval status updated successfully.')
  async updateApproval(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: UpdateVehicleApprovalDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.updateVehicleApproval(
      vehicleId,
      dto,
      user.sub,
    );
  }

  // --------------------------------------------------
  // UPDATE VEHICLE STATUS
  // --------------------------------------------------

  @Patch(':vehicleId/status')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle status updated successfully.')
  async updateStatus(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: UpdateAdminVehicleStatusDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.updateAdminVehicleStatus(
      vehicleId,
      dto,
      user.sub,
    );
  }


  // Remove Vehicle
  @Delete(':vehicleId')
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.DELETE,
  })
  @ResponseMessage('Vehicle removed successfully')
  remove(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.removeAdminVehicle(
      vehicleId,
      user.sub,
    );
  }

}
