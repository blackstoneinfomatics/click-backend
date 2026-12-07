import { Module } from '@nestjs/common';
import { ServiceAreaService } from './service-area.service';
import { ServiceAreaController } from './service-area.controller';
import { ServiceAreaRepository } from './repositories/service-area.repository';

@Module({
  providers: [ServiceAreaService,ServiceAreaRepository],
  controllers: [ServiceAreaController]
})
export class ServiceAreaModule {}
