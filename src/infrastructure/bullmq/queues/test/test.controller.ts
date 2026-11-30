import { Controller, Post } from '@nestjs/common';
import { TestQueueService } from './test.service';
import { Public } from '@/common/decorators/public.decorator';

@Controller({
    path: 'bullmq/test',
  version: '1',
})
export class TestController {
  constructor(
    private readonly testQueueService: TestQueueService,
  ) {}

  @Public()
  @Post('test-queue')
  async testQueue() {
    return this.testQueueService.addTestJob();
  }
}
