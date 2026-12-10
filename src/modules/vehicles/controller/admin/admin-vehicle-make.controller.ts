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

import { CreateVehicleMakeDto } from '../../dto/vehicle-make/create-vehicle-make.dto';
import { GetVehicleMakesDto } from '../../dto/vehicle-make/get-vehicle-makes.dto';
import { UpdateVehicleMakeDto } from '../../dto/vehicle-make/update-vehicle-make.dto';
import { UpdateVehicleMakeStatusDto } from '../../dto/vehicle-make/update-vehicle-make-status.dto';
import { VehicleMakeService } from '../../services/vehicle-make.service';

@ApiTags('Admin Vehicle Makes')
@Controller({
  path: 'admin/vehicles/makes',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleMakeController {
  constructor(private readonly vehicleMakeService: VehicleMakeService) {}

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_MAKE',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Vehicle make created successfully.')
  async create(
    @Body() dto: CreateVehicleMakeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleMakeService.create(dto, user.sub);
  }

  @Get()
  @ResponseMessage('Vehicle makes retrieved successfully.')
  async findAll(@Query() query: GetVehicleMakesDto) {
    return this.vehicleMakeService.findAll(query);
  }

  @Get(':id')
  @ResponseMessage('Vehicle make retrieved successfully.')
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.vehicleMakeService.findById(id);
  }

  @Patch(':id')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_MAKE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle make updated successfully.')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleMakeDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleMakeService.update(id, dto, user.sub);
  }

  @Patch(':id/status')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_MAKE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle make status updated successfully.')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleMakeStatusDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleMakeService.updateStatus(id, dto, user.sub);
  }

  @Delete(':id')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_MAKE',
    action: AuditAction.DELETE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle make deleted successfully.')
  async softDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleMakeService.softDelete(id, user.sub);
  }
}
