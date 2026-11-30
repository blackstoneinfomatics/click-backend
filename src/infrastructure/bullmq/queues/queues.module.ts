import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '../constants/queue.constants';
import { TestQueueModule } from './test/test.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAMES.DEFAULT,
    }),
    TestQueueModule,
  ],
  exports: [BullModule],
})
export class QueueModule {}