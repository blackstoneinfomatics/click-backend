
import {
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { AuthProviderType, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';

import { randomBytes, createHash } from 'crypto';

import { AuthProviderRepository } from './repositories/auth-provider.repository';
import { PasswordResetRepository } from './repositories/password-reset.repository';

import { RedisService } from '@/infrastructure/redis/redis.service';
import { AuthRedisKeys } from '@/infrastructure/redis/constants/redis-keys';

import { EmailService } from '@/infrastructure/email/email.service';
import { SessionService } from '../session/session.service';

import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ConfirmForgotPasswordDto } from './dto/confirm-forgot-password.dto';

interface PasswordResetCache {
  userId: string;
  tokenId: string;
}

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  private readonly tokenTtl: number;
  private readonly rateLimit = 5;
  private readonly rateLimitTtl = 3600;

  constructor(
    private readonly config: ConfigService,
    private readonly authProviderRepository: AuthProviderRepository,
    private readonly passwordResetRepository: PasswordResetRepository,
    private readonly redis: RedisService,
    private readonly emailService: EmailService,
    private readonly session: SessionService,
  ) {
    this.tokenTtl = this.config.getOrThrow<number>(
      'brevo.passwordResetTokenTtl',
    );
  }

  // ---------------------------------------
  // 1. Forgot Password
  // ---------------------------------------

  async forgotPassword(data: ForgotPasswordDto): Promise<void> {
    const email = data.email.trim().toLowerCase();

    // Find email/password authentication provider.
    const authProvider =
      await this.authProviderRepository.findByProvider(
        AuthProviderType.EMAIL_PASSWORD,
        email,
      );

    // Always return the same response for unknown accounts.
    if (!authProvider?.user) {
      return;
    }

    const user = authProvider.user;

    // Only active Super Admin accounts are eligible.
    const isSuperAdmin = user.userRoles.some(
      (userRole) =>
        userRole.role.code === 'SUPER_ADMIN' &&
        userRole.isActive &&
        !userRole.revokedAt &&
        userRole.role.isActive &&
        !userRole.role.deletedAt,
    );

    if (
      user.status !== UserStatus.ACTIVE ||
      user.deletedAt ||
      !isSuperAdmin
    ) {
      return;
    }

    // Atomic rate limiting: 5 requests per hour.
    const rateLimitKey =
      AuthRedisKeys.passwordResetRateLimit(user.id);

    const requestCount = await this.redis.incrementWithExpiry(
      rateLimitKey,
      this.rateLimitTtl,
    );

    if (requestCount > this.rateLimit) {
      return;
    }

    // Generate secure random token.
    const rawToken = randomBytes(32).toString('base64url');

    const tokenHash = createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiresAt = new Date(
      Date.now() + this.tokenTtl * 1000,
    );

    const userReferenceKey =
      AuthRedisKeys.passwordResetUser(user.id);

    // Retrieve previous recovery token reference.
    const previousTokenHash =
      await this.redis.get<string>(userReferenceKey);

    // Create new DB record and invalidate older unused tokens.
    const resetRecord = await this.passwordResetRepository.create(
      user.id,
      tokenHash,
      expiresAt,
    );

    const tokenCacheKey =
      AuthRedisKeys.passwordReset(tokenHash);

    try {
      // Remove old Redis token reference.
      if (previousTokenHash) {
        await this.redis.del(
          AuthRedisKeys.passwordReset(previousTokenHash),
        );
      }

      // Store token lookup reference.
      await this.redis.set(
        tokenCacheKey,
        {
          userId: user.id,
          tokenId: resetRecord.id,
        },
        this.tokenTtl,
      );

      // Store latest token reference for this user.
      await this.redis.set(
        userReferenceKey,
        tokenHash,
        this.tokenTtl,
      );

      // Generate frontend recovery URL.
      const adminWebUrl = this.config
        .getOrThrow<string>('brevo.adminWebUrl')
        .replace(/\/+$/, '');

      const resetUrl =
        `${adminWebUrl}/forgot-password/confirm` +
        `?token=${encodeURIComponent(rawToken)}`;

      // Send recovery email using Brevo.
      await this.emailService.sendEmail({
        to: email,
        subject: 'Click Bike Service - Password Recovery',

        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
            <h2>Click Bike Service</h2>

            <p>We received a request to reset your administrator password.</p>

            <p>
              <a
                href="${resetUrl}"
                style="
                  display: inline-block;
                  padding: 12px 24px;
                  background: #2563eb;
                  color: #ffffff;
                  text-decoration: none;
                  border-radius: 6px;
                "
              >
                Reset Password
              </a>
            </p>

            <p>This link expires in 15 minutes.</p>

            <p>If you did not request this, you can ignore this email.</p>
          </div>
        `,

        textContent:
          `Reset your Click Bike Service administrator password: ${resetUrl}`,
      });

      this.logger.log(
        `Password recovery email submitted for user ${user.id}`,
      );
    } catch (error) {
      // Invalidate the DB token if delivery or Redis setup fails.
      await this.passwordResetRepository.invalidate(
        resetRecord.id,
        user.id,
      );

      await Promise.allSettled([
        this.redis.del(tokenCacheKey),
        this.redis.del(userReferenceKey),
      ]);

      throw error;
    }
  }

  // ---------------------------------------
  // 2. Confirm Forgot Password
  // ---------------------------------------

  async confirmForgotPassword(
    data: ConfirmForgotPasswordDto,
  ): Promise<void> {
    // Hash the raw token received from frontend.
    const tokenHash = createHash('sha256')
      .update(data.token)
      .digest('hex');

    const tokenCacheKey =
      AuthRedisKeys.passwordReset(tokenHash);

    // PostgreSQL remains the source of truth.
    const resetToken =
      await this.passwordResetRepository.findValidToken(
        tokenHash,
      );

    if (!resetToken) {
      throw new UnauthorizedException(
        'Invalid or expired password recovery link.',
      );
    }

    // Check latest recovery request.
    const userReferenceKey =
      AuthRedisKeys.passwordResetUser(resetToken.userId);

    const latestTokenHash =
      await this.redis.get<string>(userReferenceKey);

    if (latestTokenHash && latestTokenHash !== tokenHash) {
      throw new UnauthorizedException(
        'Invalid or expired password recovery link.',
      );
    }

    // Validate Redis token cache if present.
    const cachedToken =
      await this.redis.get<PasswordResetCache>(tokenCacheKey);

    if (
      cachedToken &&
      (
        cachedToken.userId !== resetToken.userId ||
        cachedToken.tokenId !== resetToken.id
      )
    ) {
      throw new UnauthorizedException(
        'Invalid or expired password recovery link.',
      );
    }

    // Hash new password.
    const newPasswordHash = await argon2.hash(
      data.newPassword,
    );

    // Atomically consume token and update password.
    const updated =
      await this.passwordResetRepository.consumeAndUpdatePassword(
        resetToken.id,
        resetToken.userId,
        newPasswordHash,
      );

    if (!updated) {
      throw new UnauthorizedException(
        'Invalid or expired password recovery link.',
      );
    }

    // Clean recovery cache and revoke all sessions.
    const cleanupResults = await Promise.allSettled([
      this.redis.del(tokenCacheKey),
      this.redis.del(userReferenceKey),
    ]);

    cleanupResults.forEach((result) => {
      if (result.status === 'rejected') {
        this.logger.error(
          'Password recovery Redis cleanup failed',
          result.reason instanceof Error
            ? result.reason.stack
            : String(result.reason),
        );
      }
    });

    // Revoke PostgreSQL and Redis sessions.
    await this.session.revokeAllUserSessions(
      resetToken.userId,
    );

    this.logger.log(
      `Password recovery completed for user ${resetToken.userId}`,
    );
  }
}
