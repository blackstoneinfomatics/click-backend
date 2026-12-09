import { Module } from '@nestjs/common';
import { ServiceAreaService } from './services/service-area.service';
import { ServiceAreaController } from './controller/service-area.controller';
import { ServiceAreaRepository } from './repositories/service-area.repository';
import { ServiceAreaBoundaryController } from './controller/service-boundary.controller';
import { ServiceAreaBoundaryRepository } from './repositories/service-area-boundary.repository';
import { ServiceAreaBoundaryService } from './services/service-boundary.service';
import { ServiceAreaOperatingHoursService } from './services/service-operating-hours.service';
import { ServiceAreaOperatingHoursController } from './controller/service-operating-hours.controller';
import { ServiceAreaOperatingHoursRepository } from './repositories/service-operating-hours.repository';

@Module({
  providers: [ServiceAreaService,ServiceAreaRepository,ServiceAreaBoundaryService,ServiceAreaBoundaryRepository,ServiceAreaOperatingHoursService,ServiceAreaOperatingHoursRepository],
  controllers: [ServiceAreaController,ServiceAreaBoundaryController,ServiceAreaOperatingHoursController],
})
export class ServiceAreaModule {}
