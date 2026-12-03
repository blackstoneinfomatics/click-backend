import { ConfigService } from '@nestjs/config';
import { ConsoleSmsProvider } from './sms/console-sms.provider';
import { OTP_DELIVERY } from '../interfaces/otp-delivery.interface';

export const OtpDeliveryProvider = {
  provide: OTP_DELIVERY,
  inject: [ConfigService, ConsoleSmsProvider],
  useFactory: (
    configService: ConfigService,
    consoleSmsProvider: ConsoleSmsProvider,
  ) => {
    const provider = configService.get<string>('otp.provider');

    if (
      provider === 'console' &&
      configService.get<string>('NODE_ENV') === 'production'
    ) {
      throw new Error(
        'Console OTP provider is not allowed in production',
      );
    }

    switch (provider) {
      case 'console':
        return consoleSmsProvider;

      default:
        throw new Error(
          `Unsupported OTP provider: ${provider}`,
        );
    }
  },
};