import { Module } from '@nestjs/common';
import { ServiceAreaService } from './services/service-area.service';
import { ServiceAreaController } from './controller/service-area.controller';
import { ServiceAreaRepository } from './repositories/service-area.repository';
import { ServiceAreaBoundaryController } from './controller/service-area-boundary.controller';
import { ServiceAreaBoundaryRepository } from './repositories/service-area-boundary.repository';
import { ServiceAreaBoundaryService } from './services/service-area-boundary.service';
import { ServiceAreaOperatingHoursService } from './services/service-area-operating-hours.service';
import { ServiceAreaOperatingHoursController } from './controller/service-area-operating-hours.controller';
import { ServiceAreaOperatingHoursRepository } from './repositories/service-area-operating-hours.repository';

@Module({
  providers: [ServiceAreaService,ServiceAreaRepository,ServiceAreaBoundaryService,ServiceAreaBoundaryRepository,ServiceAreaOperatingHoursService,ServiceAreaOperatingHoursRepository],
  controllers: [ServiceAreaController,ServiceAreaBoundaryController,ServiceAreaOperatingHoursController],
})
export class ServiceAreaModule {}
