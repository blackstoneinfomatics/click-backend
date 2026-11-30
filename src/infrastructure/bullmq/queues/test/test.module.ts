import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TestProcessor } from '../../processors/test.processor';
import { TestQueueService } from './test.service';
import { TestController } from './test.controller';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'test',
    }),
  ],
  providers: [TestProcessor, TestQueueService],
  exports: [BullModule, TestQueueService],
  controllers: [TestController],
})
export class TestQueueModule {}