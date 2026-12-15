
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

import { VehicleService } from '../../services/vehicle.service';

import { CreateDriverVehicleDto } from '../../dto/driver-vehicle/create-driver-vehicle.dto';
import { UpdateDriverVehicleDto } from '../../dto/driver-vehicle/update-driver-vehicle.dto';
import { GetDriverVehiclesDto } from '../../dto/driver-vehicle/get-driver-vehicles.dto';

import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Roles } from '../../../auth/decorators/roles.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { AuditLog } from '@/common/decorators/audit-log.decorator';

import { ROLES } from '@/common/constants/roles.constants';
import { AuditAction } from '@prisma/client';
import type { JwtVerifyClaims } from '../../../auth/jwt/interfaces/jwtclaims.interface';

@ApiTags('Driver Vehicles')
@Controller({
  path: 'driver/vehicles',
  version: '1',
})
@Roles(ROLES.DRIVER)
export class DriverVehicleController {
  constructor(
    private readonly vehicleService: VehicleService,
  ) {}

  // Register Driver Vehicle
  @Post()
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.CREATE,
  })
  @ResponseMessage('Vehicle registered successfully')
  create(
    @Body() dto: CreateDriverVehicleDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.createDriverVehicle(
      dto,
      user.sub,
    );
  }

  // Get Driver Vehicles
  @Get()
  @ResponseMessage('Driver vehicles retrieved successfully')
  findAll(
    @Query() query: GetDriverVehiclesDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.findAllDriverVehicles(
      user.sub,
      query,
    );
  }

  // Get Driver Vehicle By ID
  @Get(':vehicleId')
  @ResponseMessage('Vehicle retrieved successfully')
  findById(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.findDriverVehicleById(
      vehicleId,
      user.sub,
    );
  }

  // Update Driver Vehicle
  @Patch(':vehicleId')
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE',
    action: AuditAction.UPDATE,
  })
  @ResponseMessage('Vehicle updated successfully')
  update(
    @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
    @Body() dto: UpdateDriverVehicleDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleService.updateDriverVehicle(
      vehicleId,
      dto,
      user.sub,
    );
  }


  // Remove Own Vehicle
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
    return this.vehicleService.removeDriverVehicle(
      vehicleId,
      user.sub,
    );
  }

}
