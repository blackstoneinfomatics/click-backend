import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';

import { OtpPurpose } from 'src/common/enums/otp-purpose.enum';
import { OtpChannel } from 'src/common/enums/otp-channel.enum';

export interface OtpHashContext {
  destination: string;
  purpose: OtpPurpose;
  channel: OtpChannel;
}

@Injectable()
export class OtpGeneratorService {
  private readonly otpLength: number;
  private readonly hashSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.otpLength = this.configService.getOrThrow<number>(
      'otp.length',
    );

    this.hashSecret = this.configService.getOrThrow<string>(
      'otp.hashSecret',
    );
  }

  /**
   * Generate a cryptographically secure numeric OTP.
   */
  generateOtp(): string {
    const min = 10 ** (this.otpLength - 1);
    const max = 10 ** this.otpLength;

    return randomInt(min, max).toString();
  }

  /**
   * Generate an HMAC-SHA256 digest.
   */
  hashOtp(
    otp: string,
    context: OtpHashContext,
  ): string {
    const payload = [
      context.channel,
      context.purpose,
      context.destination.trim().toLowerCase(),
      otp,
    ].join(':');

    return createHmac('sha256', this.hashSecret)
      .update(payload)
      .digest('hex');
  }

  /**
   * Verify submitted OTP against the stored digest.
   */
  verifyOtp(
    otp: string,
    storedHash: string,
    context: OtpHashContext,
  ): boolean {
    const submittedHash = this.hashOtp(otp, context);

    const submittedBuffer = Buffer.from(
      submittedHash,
      'hex',
    );

    const storedBuffer = Buffer.from(
      storedHash,
      'hex',
    );

    if (
      storedBuffer.length !== submittedBuffer.length ||
      storedBuffer.length === 0
    ) {
      return false;
    }

    return timingSafeEqual(
      submittedBuffer,
      storedBuffer,
    );
  }
}