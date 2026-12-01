import { Global, Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { EmailTestController } from './email-test/email-test.controller';

@Global()
@Module({
  providers: [EmailService],
  exports: [EmailService],
  controllers: [EmailTestController],
})
export class EmailModule {}
