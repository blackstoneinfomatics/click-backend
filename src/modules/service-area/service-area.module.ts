import { Module } from '@nestjs/common';
import { AdminServiceAreaService } from './services/admin-service-area.service';
import { AdminServiceAreaController } from './controller/admin-service-area.controller';
import { AdminServiceAreaRepository } from './repositories/admin-service-area.repository';
import { ServiceAreaBoundaryController } from './controller/service-area-boundary.controller';
import { ServiceAreaBoundaryRepository } from './repositories/service-area-boundary.repository';
import { ServiceAreaBoundaryService } from './services/service-area-boundary.service';
import { ServiceAreaOperatingHoursService } from './services/service-area-operating-hours.service';
import { ServiceAreaOperatingHoursController } from './controller/service-area-operating-hours.controller';
import { ServiceAreaOperatingHoursRepository } from './repositories/service-area-operating-hours.repository';
import { ServiceAreaOverrideController } from './controller/service-area-override.controller';
import { ServiceAreaOverrideRepository } from './repositories/service-area-override.repository';
import { ServiceAreaOverrideService } from './services/service-area-override.service';
import { RiderServiceAreaController } from './controller/rider-service-area.controller';
import { RiderServiceAreaRepository } from './repositories/rider-service-area.repository';
import { RiderServiceAreaService } from './services/rider-service-area.service';

@Module({
  providers: [
    AdminServiceAreaService,
    AdminServiceAreaRepository,
    ServiceAreaBoundaryService,
    ServiceAreaBoundaryRepository,
    ServiceAreaOperatingHoursService,
    ServiceAreaOperatingHoursRepository,
    ServiceAreaOverrideService,
    ServiceAreaOverrideRepository,
    RiderServiceAreaService,
    RiderServiceAreaRepository,
  ],
  controllers: [
    AdminServiceAreaController,
    ServiceAreaBoundaryController,
    ServiceAreaOperatingHoursController,
    ServiceAreaOverrideController,
    RiderServiceAreaController,
  ],
})
export class ServiceAreaModule {}
