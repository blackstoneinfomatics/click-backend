
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';

import { RedisService } from 'src/infrastructure/redis/redis.service';

import { OtpChannel } from 'src/common/enums/otp-channel.enum';
import { OtpPurpose } from 'src/common/enums/otp-purpose.enum';

import { OTP_REDIS_KEYS } from '@/infrastructure/redis/constants/redis-keys';

import { VERIFY_OTP_SCRIPT } from './scripts/verify-otp.script';

@Injectable()
export class OtpRepository {
  private readonly expirySeconds: number;
  private readonly cooldownSeconds: number;
  private readonly maxAttempts: number;
  private readonly verificationGrantExpirySeconds: number;

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.expirySeconds =
      this.configService.getOrThrow<number>('otp.expirySeconds');

    this.cooldownSeconds =
      this.configService.getOrThrow<number>(
        'otp.resendCooldownSeconds',
      );

    this.maxAttempts =
      this.configService.getOrThrow<number>('otp.maxAttempts');

    this.verificationGrantExpirySeconds =
      this.configService.getOrThrow<number>(
        'otp.verificationTokenExpirySeconds',
      );
  }

  // ----------------------------------
  // Destination hashing
  // ----------------------------------

  private getDestinationHash(destination: string): string {
    return createHash('sha256')
      .update(destination.trim().toLowerCase())
      .digest('hex');
  }

  // ----------------------------------
  // Redis keys
  // ----------------------------------

  private getKeys(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
  ) {
    const destinationHash =
      this.getDestinationHash(destination);

    return {
      otp: OTP_REDIS_KEYS.CODE(
        channel,
        purpose,
        destinationHash,
      ),

      attempts: OTP_REDIS_KEYS.ATTEMPTS(
        channel,
        purpose,
        destinationHash,
      ),

      cooldown: OTP_REDIS_KEYS.COOLDOWN(
        channel,
        purpose,
        destinationHash,
      ),
    };
  }

  // ----------------------------------
  // Verification grant context
  // ----------------------------------

  private getGrantContextHash(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
    context?: string,
  ): string {
    const destinationHash =
      this.getDestinationHash(destination);

    return createHash('sha256')
      .update(`${channel}:${purpose}:${destinationHash}:${context ?? ''}`)
      .digest('hex');
  }

  // ----------------------------------
  // Save OTP atomically
  // ----------------------------------

  async saveOtp(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
    otpHash: string,
  ): Promise<void> {
    const keys = this.getKeys(
      channel,
      purpose,
      destination,
    );

    const script = `
      redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
      redis.call('SET', KEYS[2], '0', 'EX', ARGV[2])
      return 1
    `;

    await this.redisService.evalScript<number>(
      script,
      [keys.otp, keys.attempts],
      [otpHash, this.expirySeconds],
    );
  }

  // ----------------------------------
  // Delete OTP and attempts
  // ----------------------------------

  async deleteOtp(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
  ): Promise<void> {
    const keys = this.getKeys(
      channel,
      purpose,
      destination,
    );

    await this.redisService.deleteMany(
      keys.otp,
      keys.attempts,
    );
  }

  // ----------------------------------
  // Acquire resend cooldown
  // ----------------------------------

  async setCooldown(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
    ownerToken: string,
  ): Promise<boolean> {
    const keys = this.getKeys(
      channel,
      purpose,
      destination,
    );

    return this.redisService.setIfNotExists(
      keys.cooldown,
      ownerToken,
      this.cooldownSeconds,
    );
  }

  // ----------------------------------
  // Check resend cooldown
  // ----------------------------------

  async isCooldownActive(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
  ): Promise<boolean> {
    const keys = this.getKeys(
      channel,
      purpose,
      destination,
    );

    return this.redisService.exists(keys.cooldown);
  }

  // ----------------------------------
  // Release cooldown safely
  // ----------------------------------

  async releaseCooldown(
    channel: OtpChannel,
    purpose: OtpPurpose,
    destination: string,
    ownerToken: string,
  ): Promise<void> {
    const keys = this.getKeys(
      channel,
      purpose,
      destination,
    );

    const script = `
      if redis.call('GET', KEYS[1]) == ARGV[1] then
        return redis.call('DEL', KEYS[1])
      end

      return 0
    `;

    await this.redisService.evalScript<number>(
      script,
      [keys.cooldown],
      [ownerToken],
    );
  }

  // ----------------------------------
  // Atomic OTP verification + grant
  // ----------------------------------

 async verifyAndConsumeOtp(
  channel: OtpChannel,
  purpose: OtpPurpose,
  destination: string,
  submittedHash: string,
  verificationToken: string,
  context?: string,
): Promise<number> {
  const keys = this.getKeys(
    channel,
    purpose,
    destination,
  );

  const grantHash = createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  const grantKey = `otp:grant:${grantHash}`;

  const contextHash = this.getGrantContextHash(
    channel,
    purpose,
    destination,
    context,
  );

  return this.redisService.evalScript<number>(
    VERIFY_OTP_SCRIPT,
    [keys.otp, keys.attempts, grantKey],
    [
      submittedHash,
      this.maxAttempts,
      this.expirySeconds,
      contextHash,
      this.verificationGrantExpirySeconds,
    ],
  );
}

  // ----------------------------------
  // Consume verification grant once
  // ----------------------------------

  async consumeVerificationGrant(
  verificationToken: string,
  channel: OtpChannel,
  purpose: OtpPurpose,
  destination: string,
  context?: string,
): Promise<boolean> {
  const grantHash = createHash('sha256')
    .update(verificationToken)
    .digest('hex');

  const grantKey = `otp:grant:${grantHash}`;

  const contextHash = this.getGrantContextHash(
    channel,
    purpose,
    destination,
    context,
  );

  const script = `
    local stored = redis.call('GET', KEYS[1])

    if stored and stored == ARGV[1] then
      redis.call('DEL', KEYS[1])
      return 1
    end

    return 0
  `;

  const result = await this.redisService.evalScript<number>(
    script,
    [grantKey],
    [contextHash],
  );

  return result === 1;
}
}
