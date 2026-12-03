import { Module } from '@nestjs/common';

import { OtpRepository } from './repositories/otp.repository';
import { OtpGeneratorService } from './services/otp-generator.service';
import { OtpService } from './services/otp.service';

import { ConsoleSmsProvider } from './providers/sms/console-sms.provider';
import { OtpDeliveryProvider } from './providers/otp-delivery.factory';
import { OtpTestController } from './controllers/otp-test.controller';

@Module({
  controllers: [
    ...(process.env.NODE_ENV !== 'production' ? [OtpTestController] : []),
  ],
  providers: [
    OtpRepository,
    OtpGeneratorService,
    OtpService,
    ConsoleSmsProvider,
    OtpDeliveryProvider,
  ],
  exports: [OtpService],
})
export class OtpModule {}
