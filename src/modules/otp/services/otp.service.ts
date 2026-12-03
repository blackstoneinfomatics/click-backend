import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

import { randomBytes } from 'crypto';

import { ConfigService } from '@nestjs/config';

import type { OtpDeliveryInterface } from '../interfaces/otp-delivery.interface';

import { OTP_DELIVERY } from '../interfaces/otp-delivery.interface';
import { OtpGeneratorService } from './otp-generator.service';
import { OtpRepository } from '../repositories/otp.repository';

import { OtpChannel } from 'src/common/enums/otp-channel.enum';
import { OtpPurpose } from 'src/common/enums/otp-purpose.enum';

@Injectable()
export class OtpService {
  private readonly otpLength: number;
  private readonly verificationGrantExpirySeconds: number;

  constructor(
    private readonly otpGeneratorService: OtpGeneratorService,
    private readonly otpRepository: OtpRepository,
    private readonly configService: ConfigService,

    @Inject(OTP_DELIVERY)
    private readonly otpDelivery: OtpDeliveryInterface,
  ) {
    this.otpLength = this.configService.getOrThrow<number>('otp.length');
    this.verificationGrantExpirySeconds =
      this.configService.getOrThrow<number>(
        'otp.verificationTokenExpirySeconds',
      );
  }

  // ----------------------------------
  // Send OTP
  // ----------------------------------

  async sendOtp(params: {
    destination: string;
    channel: OtpChannel;
    purpose: OtpPurpose;
  }) {
    const { destination, channel, purpose } = params;

    if (!destination?.trim()) {
      throw new BadRequestException('Destination is required');
    }

    // Currently only SMS delivery is implemented.
    if (channel !== OtpChannel.SMS) {
      throw new BadRequestException('Email OTP delivery is not available yet');
    }

    const normalizedDestination = destination.trim();

    const ownerToken = randomBytes(16).toString('hex');

    const cooldownAcquired = await this.otpRepository.setCooldown(
      channel,
      purpose,
      normalizedDestination,
      ownerToken,
    );

    if (!cooldownAcquired) {
      throw new HttpException(
        'Please wait before requesting another OTP',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    try {
      const otp = this.otpGeneratorService.generateOtp();

      const otpHash = this.otpGeneratorService.hashOtp(otp, {
        destination: normalizedDestination,
        purpose,
        channel,
      });

      await this.otpRepository.saveOtp(
        channel,
        purpose,
        normalizedDestination,
        otpHash,
      );

      await this.otpDelivery.sendOtp({
        destination: normalizedDestination,
        otp,
        purpose,
      });

      return {
        expiresIn: this.configService.getOrThrow<number>('otp.expirySeconds'),
        resendAfter: this.configService.getOrThrow<number>(
          'otp.resendCooldownSeconds',
        ),
      };
    } catch (error) {
      await this.otpRepository.deleteOtp(
        channel,
        purpose,
        normalizedDestination,
      );

      await this.otpRepository.releaseCooldown(
        channel,
        purpose,
        normalizedDestination,
        ownerToken,
      );

      throw new ServiceUnavailableException(
        'Unable to send OTP. Please try again',
      );
    }
  }

  // ----------------------------------
  // Verify OTP
  // ----------------------------------

 async verifyOtp(params: {
  destination: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  otp: string;
  context?: string;
}) {
  const { destination, channel, purpose, otp, context } = params;

  if (!destination?.trim()) {
    throw new BadRequestException('Destination is required');
  }

  if (
    typeof otp !== 'string' ||
    !new RegExp(`^\\d{${this.otpLength}}$`).test(otp)
  ) {
    throw new BadRequestException('Invalid OTP format');
  }

  if (channel !== OtpChannel.SMS) {
    throw new BadRequestException(
      'Email OTP verification is not available yet',
    );
  }

  const normalizedDestination = destination.trim();

  const submittedHash = this.otpGeneratorService.hashOtp(otp, {
    destination: normalizedDestination,
    purpose,
    channel,
  });

  const verificationToken = randomBytes(32).toString('base64url');

  const result = await this.otpRepository.verifyAndConsumeOtp(
    channel,
    purpose,
    normalizedDestination,
    submittedHash,
    verificationToken,
    context,
  );

  switch (result) {
    case 1:
      return {
        verified: true,
        verificationToken,
        expiresIn: this.verificationGrantExpirySeconds,
      };

    case 0:
      throw new UnauthorizedException('Invalid OTP');

    case -1:
      throw new BadRequestException('OTP expired or not found');

    case -2:
      throw new HttpException(
        'Please wait before requesting another OTP',
        HttpStatus.TOO_MANY_REQUESTS,
      );

    default:
      throw new ServiceUnavailableException('OTP verification failed');
  }
}

  // ----------------------------------
  // Consume verification grant
  // ----------------------------------

 async consumeVerificationGrant(params: {
  verificationToken: string;
  destination: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  context?: string;
}): Promise<void> {
  const isValid = await this.otpRepository.consumeVerificationGrant(
    params.verificationToken,
    params.channel,
    params.purpose,
    params.destination.trim(),
    params.context,
  );

  if (!isValid) {
    throw new UnauthorizedException(
      'Invalid or expired verification token',
    );
  }
}
}
