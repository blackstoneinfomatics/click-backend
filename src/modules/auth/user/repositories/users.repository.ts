import { PrismaService } from '@/infrastructure/database/prisma.service';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Gender } from '@prisma/client';
import { UpdateProfileDto } from '../dto/update-profile.dto';

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveUserRole(userId: string, roleId: string, roleName: string) {
    return this.prisma.userRole.findFirst({
      where: {
        userId,
        roleId,
        isActive: true,
        revokedAt: null,
        role: {
          code: roleName,
        },
        user: {
          deletedAt: null,
          status: 'ACTIVE',
        },
      },
      include: {
        user: true,
        role: true,
      },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const existingUser = await tx.user.findFirst({
          where: {
            id: userId,
            deletedAt: null,
          },
          select: {
            id: true,
            email: true,
            userCode: true,
          },
        });

        if (!existingUser) {
          throw new NotFoundException('User not found');
        }

        const updateData: Prisma.UserUpdateInput = {};

        if (dto.firstName !== undefined) {
          updateData.firstName = dto.firstName;
        }

        if (dto.lastName !== undefined) {
          updateData.lastName = dto.lastName;
        }

        if (dto.gender !== undefined) {
          updateData.gender = dto.gender as Gender | null;
        }

        if (dto.dateOfBirth !== undefined) {
          updateData.dateOfBirth = dto.dateOfBirth
            ? new Date(dto.dateOfBirth)
            : null;
        }

        const emailChanged =
          dto.email !== undefined &&
          dto.email.toLowerCase() !== existingUser.email;

        if (emailChanged) {
          const email = dto.email!.toLowerCase();

          const emailExists = await tx.user.findFirst({
            where: {
              email,
              id: { not: userId },
              deletedAt: null,
            },
            select: { id: true },
          });

          if (emailExists) {
            throw new ConflictException('Email is already registered');
          }

          const emailProvider = await tx.authProvider.findFirst({
            where: {
              userId,
              providerType: 'EMAIL_PASSWORD',
            },
            select: { id: true },
          });

          if (!emailProvider) {
            throw new BadRequestException(
              'Email/password authentication provider not found',
            );
          }

          updateData.email = email;
          updateData.emailVerified = false;

          await tx.authProvider.update({
            where: { id: emailProvider.id },
            data: {
              providerUserId: email,
            },
          });
        }

        if (dto.firstName !== undefined || dto.lastName !== undefined) {
          const firstName =
            dto.firstName ??
            (
              await tx.user.findUniqueOrThrow({
                where: { id: userId },
                select: { firstName: true },
              })
            ).firstName;

          const lastName =
            dto.lastName !== undefined
              ? dto.lastName
              : (
                  await tx.user.findUniqueOrThrow({
                    where: { id: userId },
                    select: { lastName: true },
                  })
                ).lastName;

          updateData.displayName = [firstName, lastName]
            .filter(Boolean)
            .join(' ');
        }

        return tx.user.update({
          where: { id: userId },
          data: updateData,
          select: {
            id: true,
            userCode: true,
            firstName: true,
            lastName: true,
            displayName: true,
            email: true,
            phoneNumber: true,
            gender: true,
            dateOfBirth: true,
            avatarUrl: true,
            status: true,
            emailVerified: true,
            phoneVerified: true,
            updatedAt: true,
          },
        });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email is already registered');
      }

      throw error;
    }
  }
}
