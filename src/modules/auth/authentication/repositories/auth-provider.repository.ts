import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { AuthProviderType, Prisma } from '@prisma/client';

@Injectable()
export class AuthProviderRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByProvider(provider: AuthProviderType, providerUserId: string) {
    return this.prisma.authProvider.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: {
        user: {
          include: {
            userRoles: {
              where: {
                isActive: true,
                revokedAt: null,
              },
              include: {
                role: true,
              },
            },
          },
        },
      },
    });
  }

  async findActivePhoneProvider(providerUserId: string) {
  return this.prisma.authProvider.findFirst({
    where: {
      provider: AuthProviderType.PHONE_OTP,
      providerUserId,
      deletedAt: null,
    },
    include: {
      user: {
        include: {
          userRoles: {
            where: {
              isActive: true,
              revokedAt: null,
            },
            include: {
              role: true,
            },
          },
        },
      },
    },
  });
}

  async findByUserAndProvider(userId: string, provider: AuthProviderType) {
    return this.prisma.authProvider.findFirst({
      where: {
        userId,
        provider,
        deletedAt: null,
      },
    });
  }

  async updatePasswordHash(
    providerId: string,
    currentPasswordHash: string,
    newPasswordHash: string,
  ) {
    return this.prisma.authProvider.updateMany({
      where: {
        id: providerId,
        passwordHash: currentPasswordHash,
        deletedAt: null,
      },
      data: {
        passwordHash: newPasswordHash,
      },
    });
  }



async createPhoneOtpProvider(
  userId: string,
  phoneNumber: string,
) {
  const existing = await this.findByProvider(
    AuthProviderType.PHONE_OTP,
    phoneNumber,
  );

  if (existing) {
    if (existing.userId !== userId) {
      throw new ConflictException(
        'Phone number is already linked to another account',
      );
    }

    return existing;
  }

  try {
    return await this.prisma.authProvider.create({
      data: {
        userId,
        provider: AuthProviderType.PHONE_OTP,
        providerUserId: phoneNumber,
        isPrimary: true,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Phone number is already registered',
      );
    }

    throw error;
  }
}
async createPhoneOtpProviderWithTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  phoneNumber: string,
) {
  const existing = await tx.authProvider.findUnique({
    where: {
      provider_providerUserId: {
        provider: AuthProviderType.PHONE_OTP,
        providerUserId: phoneNumber,
      },
    },
  });

  if (existing) {
    if (existing.userId !== userId) {
      throw new ConflictException(
        'Phone number is already linked to another account',
      );
    }

    return existing;
  }

  return tx.authProvider.create({
    data: {
      userId,
      provider: AuthProviderType.PHONE_OTP,
      providerUserId: phoneNumber,
      isPrimary: true,
    },
  });
}

}
