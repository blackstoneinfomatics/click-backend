import { Module } from '@nestjs/common';
import { ServiceAreaService } from './services/service-area.service';
import { ServiceAreaController } from './controller/service-area.controller';
import { ServiceAreaRepository } from './repositories/service-area.repository';
import { ServiceAreaBoundaryController } from './controller/service-boundary.controller';
import { ServiceAreaBoundaryRepository } from './repositories/service-area-boundary.repository';
import { ServiceAreaBoundaryService } from './services/service-boundary.service';

@Module({
  providers: [ServiceAreaService,ServiceAreaRepository,ServiceAreaBoundaryService,ServiceAreaBoundaryRepository],
  controllers: [ServiceAreaController,ServiceAreaBoundaryController],
})
export class ServiceAreaModule {}
