import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { ROLES } from '@/common/constants/roles.constants';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

import { Roles } from '../../../auth/decorators/roles.decorator';

import { GetVehicleModelsDto } from '../../dto/vehicle-model/get-vehicle-models.dto';
import { VehicleModelService } from '../../services/vehicle-model.service';

@ApiTags('Admin Vehicle Model Lookups')
@Controller({
  path: 'admin/vehicles',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminVehicleModelLookupController {
  constructor(
    private readonly vehicleModelService: VehicleModelService,
  ) {}

  @Get('makes/:makeId/models')
  @ResponseMessage('Vehicle models by make retrieved successfully.')
  async findByMake(
    @Param('makeId', ParseUUIDPipe) makeId: string,
    @Query() query: GetVehicleModelsDto,
  ) {
    return this.vehicleModelService.findByMake(makeId, query);
  }

  @Get('types/:typeId/models')
  @ResponseMessage('Vehicle models by type retrieved successfully.')
  async findByType(
    @Param('typeId', ParseUUIDPipe) typeId: string,
    @Query() query: GetVehicleModelsDto,
  ) {
    return this.vehicleModelService.findByType(typeId, query);
  }
}