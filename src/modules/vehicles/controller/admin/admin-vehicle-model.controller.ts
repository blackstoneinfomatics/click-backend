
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

import { CreateVehicleModelDto } from '../../dto/vehicle-model/create-vehicle-model.dto';
import { GetVehicleModelsDto } from '../../dto/vehicle-model/get-vehicle-models.dto';
import { UpdateVehicleModelDto } from '../../dto/vehicle-model/update-vehicle-model.dto';
import { UpdateVehicleModelStatusDto } from '../../dto/vehicle-model/update-vehicle-model-status.dto';
import { VehicleModelService } from '../../services/vehicle-model.service';

@ApiTags('Admin Vehicle Models')
@Controller({
  path: 'admin/vehicles/models',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleModelController {
  constructor(
    private readonly vehicleModelService: VehicleModelService,
  ) {}

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'VEHICLE_MANAGEMENT',
    entity: 'VEHICLE_MODEL',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Vehicle model created successfully.')
  async create(
    @Body() dto: CreateVehicleModelDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleModelService.create(dto);
  }

  @Get()
  @ResponseMessage('Vehicle models retrieved successfully.')
  async findAll(@Query() query: GetVehicleModelsDto) {
    return this.vehicleModelService.findAll(query);
  }

  @Get(':id')
  @ResponseMessage('Vehicle model retrieved successfully.')
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.vehicleModelService.findById(id);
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
    entity: 'VEHICLE_MODEL',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle model updated successfully.')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleModelDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleModelService.update(id, dto);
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
    entity: 'VEHICLE_MODEL',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle model status updated successfully.')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleModelStatusDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleModelService.updateStatus(id, dto);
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
    entity: 'VEHICLE_MODEL',
    action: AuditAction.DELETE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Vehicle model deleted successfully.')
  async softDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.vehicleModelService.softDelete(id);
  }
}
