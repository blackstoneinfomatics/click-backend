import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QueueModule } from './queues/queues.module';

@Module({
   imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: configService.getOrThrow('bullmq.connection'),
        defaultJobOptions: configService.getOrThrow(
          'bullmq.defaultJobOptions',
        ),
      }),
    }),
    QueueModule,
  ],
  exports: [BullModule],
})
export class BullmqModule {}