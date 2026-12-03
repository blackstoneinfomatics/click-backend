import { Injectable, Logger } from '@nestjs/common';
import {
  OtpDeliveryInterface,
  OtpDeliveryParams,
} from '../../interfaces/otp-delivery.interface';

@Injectable()
export class ConsoleSmsProvider implements OtpDeliveryInterface {
  private readonly logger = new Logger(ConsoleSmsProvider.name);

  async sendOtp(params: OtpDeliveryParams): Promise<void> {
    this.logger.log(
      `[OTP DELIVERY] Channel: SMS | Destination: ${params.destination} | Purpose: ${params.purpose} | OTP: ${params.otp}`,
    );
  }
}