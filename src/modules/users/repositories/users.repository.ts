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
              provider: 'EMAIL_PASSWORD',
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

  async findByPhoneNumber(phoneNumber: string) {
    return this.prisma.user.findFirst({
      where: {
        phoneNumber,
        deletedAt: null,
      },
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
    });
  }

  async findRoleByCode(roleCode: string) {
    return this.prisma.role.findUnique({
      where: {
        code: roleCode,
      },
    });
  }

 async createUserWithRole(data: {
  phoneNumber: string;
  firstName: string;
  lastName?: string;
  email?: string;
  gender?: Gender;
  dateOfBirth?: Date;
  roleId: string;
}) {
  return this.prisma.$transaction(async (tx) => {
    const role = await tx.role.findFirst({
      where: {
        id: data.roleId,
        isActive: true,
        deletedAt: null,
      },
    });

    if (!role || !['RIDER', 'DRIVER'].includes(role.code)) {
      throw new BadRequestException('Invalid user role');
    }

    const userCode = await this.generateUserCode(tx);

    const user = await tx.user.create({
      data: {
        userCode,
        phoneNumber: data.phoneNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        displayName: [data.firstName, data.lastName]
          .filter(Boolean)
          .join(' '),
        email: data.email?.toLowerCase(),
        gender: data.gender,
        dateOfBirth: data.dateOfBirth,
        phoneVerified: true,
        status: 'ACTIVE',
      },
    });

    await tx.userRole.create({
      data: {
        userId: user.id,
        roleId: role.id,
        isActive: true,
      },
    });

    return user;
  });
}

  async assignRoleToExistingUser(userId: string, roleId: string) {
    return this.prisma.$transaction(async (tx) => {
      const existingRole = await tx.userRole.findUnique({
        where: {
          userId_roleId: {
            userId,
            roleId,
          },
        },
      });

      if (existingRole) {
        if (existingRole.isActive && !existingRole.revokedAt) {
          return existingRole;
        }

        return tx.userRole.update({
          where: { id: existingRole.id },
          data: {
            isActive: true,
            revokedAt: null,
            revokedBy: null,
            assignedAt: new Date(),
          },
        });
      }

      return tx.userRole.create({
        data: {
          userId,
          roleId,
          isActive: true,
        },
      });
    });
  }

  private async generateUserCode(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const result = await tx.$queryRaw<{ id: bigint }[]>`
    SELECT nextval('user_code_seq') AS id
  `;

    return `USR${result[0].id.toString().padStart(6, '0')}`;
  }

  async findByPhoneNumberWithTransaction(
  tx: Prisma.TransactionClient,
  phoneNumber: string,
) {
  return tx.user.findFirst({
    where: {
      phoneNumber,
      deletedAt: null,
    },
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
  });
}

async createUserWithTransaction(
  tx: Prisma.TransactionClient,
  data: {
    phoneNumber: string;
    firstName: string;
    lastName?: string;
    email?: string;
    gender?: Gender;
    dateOfBirth?: Date;
  },
) {
  const userCode = await this.generateUserCode(tx);

  return tx.user.create({
    data: {
      userCode,
      phoneNumber: data.phoneNumber,
      firstName: data.firstName,
      lastName: data.lastName,
      displayName: [data.firstName, data.lastName]
        .filter(Boolean)
        .join(' '),
      email: data.email,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth,
      phoneVerified: false,
      status: 'ACTIVE',
    },
  });
}

async findRoleByCodeWithTransaction(
  tx: Prisma.TransactionClient,
  roleCode: string,
) {
  return tx.role.findFirst({
    where: {
      code: roleCode,
      isActive: true,
      deletedAt: null,
    },
  });
}

async findByPhoneNumberIncludingDeletedWithTransaction(
  tx: Prisma.TransactionClient,
  phoneNumber: string,
) {
  return tx.user.findFirst({
    where: {
      phoneNumber,
    },
    include: {
      userRoles: {
        include: {
          role: true,
        },
      },
    },
  });
}

async assignRoleToExistingUserWithTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  roleId: string,
) {
  const existingRole = await tx.userRole.findUnique({
    where: {
      userId_roleId: {
        userId,
        roleId,
      },
    },
  });

  if (existingRole) {
    if (existingRole.isActive && !existingRole.revokedAt) {
      return existingRole;
    }

    return tx.userRole.update({
      where: {
        id: existingRole.id,
      },
      data: {
        isActive: true,
        assignedAt: new Date(),
        revokedAt: null,
        revokedBy: null,
      },
    });
  }

  return tx.userRole.create({
    data: {
      userId,
      roleId,
      isActive: true,
    },
  });
}
}
