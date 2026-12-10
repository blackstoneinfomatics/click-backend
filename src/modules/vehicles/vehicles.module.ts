import { Module } from '@nestjs/common';
import { AdminVehicleTypeController } from './controller/admin/admin-vehicle-type.controller';
import { VehicleTypeRepository } from './repositories/vehicle-type.repository';
import { VehicleTypeService } from './services/vehicle-type.service';
import { AdminVehicleMakeController } from './controller/admin/admin-vehicle-make.controller';
import { VehicleMakeRepository } from './repositories/vehicle-make.repository';
import { VehicleMakeService } from './services/vehicle-make.service';
import { AdminVehicleModelController } from './controller/admin/admin-vehicle-model.controller';
import { VehicleModelRepository } from './repositories/vehicle-model.repository';
import { VehicleModelService } from './services/vehicle-model.service';
import { AdminVehicleModelLookupController } from './controller/admin/admin-vehicle-model-lookup.controller';
import { AdminVehicleDocumentTypeController } from './controller/admin/admin-vehicle-document-type.controller';
import { VehicleDocumentTypeRepository } from './repositories/vehicle-document-type.repository';
import { VehicleDocumentTypeService } from './services/vehicle-document-type.service';

@Module({
  controllers: [
    AdminVehicleTypeController,
    AdminVehicleModelLookupController,
    AdminVehicleMakeController,
    AdminVehicleModelController,
    AdminVehicleDocumentTypeController,
  ],
  providers: [
    VehicleTypeService,
    VehicleMakeService,
    VehicleTypeRepository,
    VehicleMakeRepository,
    VehicleModelService,
    VehicleModelRepository,
    VehicleDocumentTypeService,
    VehicleDocumentTypeRepository,
  ],
  exports: [VehicleTypeService, VehicleMakeService, VehicleModelService, VehicleDocumentTypeService],
})
export class VehiclesModule {}
