
import { Injectable } from '@nestjs/common';
import { AuthProviderType, Prisma } from '@prisma/client';
import { PrismaService } from '@/infrastructure/database/prisma.service';

@Injectable()
export class PasswordResetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.passwordResetToken.updateMany({
        where: {
          userId,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      return tx.passwordResetToken.create({
        data: {
          userId,
          tokenHash,
          expiresAt,
        },
      });
    });
  }

  async findValidToken(tokenHash: string) {
    return this.prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
    });
  }

  async consumeAndUpdatePassword(
    tokenId: string,
    userId: string,
    newPasswordHash: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const tokenResult = await tx.passwordResetToken.updateMany({
        where: {
          id: tokenId,
          userId,
          usedAt: null,
          expiresAt: {
            gt: new Date(),
          },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (tokenResult.count !== 1) {
        return false;
      }

      const passwordResult = await tx.authProvider.updateMany({
        where: {
          userId,
          provider: AuthProviderType.EMAIL_PASSWORD,
          deletedAt: null,
        },
        data: {
          passwordHash: newPasswordHash,
        },
      });

      if (passwordResult.count !== 1) {
        throw new Error(
          'Email/password authentication provider not found.',
        );
      }

      return true;
    });
  }


async invalidate(
  tokenId: string,
  userId: string,
): Promise<void> {
  await this.prisma.passwordResetToken.updateMany({
    where: {
      id: tokenId,
      userId,
      usedAt: null,
    },
    data: {
      usedAt: new Date(),
    },
  });
}

}
