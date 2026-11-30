import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';

@Processor('test')
export class TestProcessor extends WorkerHost {
  private readonly logger = new Logger(TestProcessor.name);

  async process(job: Job): Promise<void> {
    this.logger.log(`Processing job: ${job.id}`);

    this.logger.log(`Job data: ${JSON.stringify(job.data)}`);

    // Test processing
    await new Promise((resolve) => setTimeout(resolve, 1000));

    this.logger.log(`Job completed: ${job.id}`);
  }
}