import { Injectable } from '@nestjs/common';
import {
  Prisma,
  DriverApprovalStatus,
  DriverOperationalStatus,
  DriverEligibilityStatus,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';
import { GetDriverProfilesDto } from '../dto/driver-profile/get-driver-profiles.dto';

@Injectable()
export class DriverProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: GetDriverProfilesDto) {
  const {
    page,
    limit,
    search,
    driverCategory,
    employmentType,
    onboardingStatus,
    approvalStatus,
    operationalStatus,
    eligibilityStatus,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: Prisma.DriverProfileWhereInput = {
    deletedAt: null,

    user: {
      deletedAt: null,
    },

    ...(driverCategory && { driverCategory }),
    ...(employmentType && { employmentType }),
    ...(onboardingStatus && { onboardingStatus }),
    ...(approvalStatus && { approvalStatus }),
    ...(operationalStatus && { operationalStatus }),
    ...(eligibilityStatus && { eligibilityStatus }),

    ...(search && {
      OR: [
        {
          employeeCode: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          user: {
            firstName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            lastName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            email: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            phoneNumber: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            userCode: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
      ],
    }),
  };

  const [items, totalItems] = await Promise.all([
    this.prisma.driverProfile.findMany({
      where,
      ...getPagination(query),
      select: {
        id: true,
        userId: true,
        driverCategory: true,
        employmentType: true,
        onboardingSource: true,
        employeeCode: true,
        onboardingStatus: true,
        approvalStatus: true,
        operationalStatus: true,
        eligibilityStatus: true,
        onboardingCompletedAt: true,
        approvedAt: true,
        approvedById: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            userCode: true,
            firstName: true,
            lastName: true,
            displayName: true,
            email: true,
            phoneNumber: true,
            gender: true,
            avatarUrl: true,
            status: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            userCode: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        [sortBy]: sortOrder,
      },
    }),

    this.prisma.driverProfile.count({
      where,
    }),
  ]);

  return {
    items,
    totalItems,
    page,
    limit,
  };
}

  async findById(id: string) {
    return this.prisma.driverProfile.findFirst({
      where: {
        id,
        deletedAt: null,
        user: {
          deletedAt: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            userCode: true,
            firstName: true,
            lastName: true,
            displayName: true,
            email: true,
            phoneNumber: true,
            gender: true,
            avatarUrl: true,
            dateOfBirth: true,
            status: true,
            emailVerified: true,
            phoneVerified: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        approvedBy: {
          select: {
            id: true,
            userCode: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  // Include deleted records because unique constraints
  // continue reserving their user IDs.
  async findByUserId(userId: string) {
    return this.prisma.driverProfile.findUnique({
      where: { userId },
    });
  }

  async findByUserIdWithTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
  ) {
    return tx.driverProfile.findUnique({
      where: { userId },
    });
  }

  // Include deleted records because database unique constraints
  // continue reserving employee codes.
  async findByEmployeeCode(employeeCode: string) {
    return this.prisma.driverProfile.findUnique({
      where: { employeeCode },
    });
  }

  async findByEmployeeCodeWithTransaction(
    tx: Prisma.TransactionClient,
    employeeCode: string,
  ) {
    return tx.driverProfile.findUnique({
      where: { employeeCode },
    });
  }

  async create(
    tx: Prisma.TransactionClient,
    data: Prisma.DriverProfileCreateInput,
  ) {
    const employeeCode = await this.generateEmployeeCode(tx);

    return tx.driverProfile.create({
      data: {
        ...data,
        employeeCode,
      },
    });
  }

  async update(
    id: string,
    data: Prisma.DriverProfileUpdateInput,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data,
    });
  }

  async updateApproval(
    id: string,
    approvalStatus: DriverApprovalStatus,
    approvedAt: Date | null,
    approvedById: string | null,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data: {
        approvalStatus,
        approvedAt,
        approvedBy: approvedById
          ? { connect: { id: approvedById } }
          : { disconnect: true },
      },
    });
  }

  async updateOperationalStatus(
    id: string,
    operationalStatus: DriverOperationalStatus,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data: {
        operationalStatus,
      },
    });
  }

  async updateEligibility(
    id: string,
    eligibilityStatus: DriverEligibilityStatus,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data: {
        eligibilityStatus,
      },
    });
  }

  async updateOnboardingStatus(
    id: string,
    onboardingStatus: Prisma.DriverProfileUpdateInput['onboardingStatus'],
    onboardingCompletedAt?: Date | null,
    tx?: Prisma.TransactionClient,
  ) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data: {
        onboardingStatus,
        ...(onboardingCompletedAt !== undefined && {
          onboardingCompletedAt,
        }),
      },
    });
  }

  async softDelete(id: string, tx?: Prisma.TransactionClient) {
    const prisma = tx ?? this.prisma;

    return prisma.driverProfile.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  private async generateEmployeeCode(
    tx: Prisma.TransactionClient,
  ): Promise<string> {
    const result = await tx.$queryRaw<{ id: bigint }[]>`
    SELECT nextval('driver_employee_code_seq') AS id
  `;

    return `EMP${result[0].id.toString().padStart(6, '0')}`;
  }


async findByIdWithTransaction(
  tx: Prisma.TransactionClient,
  id: string,
) {
  return tx.driverProfile.findFirst({
    where: {
      id,
      deletedAt: null,
      user: {
        deletedAt: null,
      },
    },
    include: {
      user: true,
    },
  });
}

async updateProfile(
  tx: Prisma.TransactionClient,
  id: string,
  userData: Prisma.UserUpdateInput,
  driverData: Prisma.DriverProfileUpdateInput,
) {
  return tx.driverProfile.update({
    where: { id },
    data: {
      ...driverData,
      user: {
        update: userData,
      },
    },
    include: {
      user: true,
    },
  });
}

}
