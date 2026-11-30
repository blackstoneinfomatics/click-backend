import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class TestQueueService {
  constructor(
    @InjectQueue('test')
    private readonly testQueue: Queue,
  ) {}

  async addTestJob() {
    return this.testQueue.add('test-job', {
      message: 'BullMQ connection successful',
      createdAt: new Date().toISOString(),
    });
  }
}