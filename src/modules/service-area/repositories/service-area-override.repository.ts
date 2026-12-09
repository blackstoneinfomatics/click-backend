import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import {
  Prisma,
  ServiceAreaOverride,
  ServiceAreaOverrideSource,
  ServiceAreaOverrideType,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';

@Injectable()
export class ServiceAreaOverrideRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findServiceArea(id: string) {
    return this.prisma.serviceArea.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        status: true,
        is24x7: true,
        timezone: true,
      },
    });
  }

  async findMany(
  serviceAreaId: string,
  where: Prisma.ServiceAreaOverrideWhereInput,
  skip: number,
  take: number,
) {
  return this.prisma.serviceAreaOverride.findMany({
    where: {
      serviceAreaId,
      ...where,
    },
    orderBy: {
      startsAt: 'desc',
    },
    skip,
    take,
  });
}

async count(
  serviceAreaId: string,
  where: Prisma.ServiceAreaOverrideWhereInput,
) {
  return this.prisma.serviceAreaOverride.count({
    where: {
      serviceAreaId,
      ...where,
    },
  });
}
async findById(
  serviceAreaId: string,
  overrideId: string,
) {
  return this.prisma.serviceAreaOverride.findFirst({
    where: {
      id: overrideId,
      serviceAreaId,
      serviceArea: {
        deletedAt: null,
      },
    },
  });
}


async createWithOverlapCheck(
  data: Prisma.ServiceAreaOverrideUncheckedCreateInput,
) {
  return this.prisma.$transaction(async (tx) => {
    const { serviceAreaId, startsAt, endsAt } = data;

    if (
      typeof serviceAreaId !== 'string' ||
      !(startsAt instanceof Date)
    ) {
      throw new Error('Invalid override creation data.');
    }

    // Lock this service area while checking and creating.
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${serviceAreaId}, 0)
      )
    `;

    const where: Prisma.ServiceAreaOverrideWhereInput = {
      serviceAreaId,
      ...(endsAt instanceof Date
        ? { startsAt: { lt: endsAt } }
        : {}),
      OR: [
        { endsAt: null },
        { endsAt: { gt: startsAt } },
      ],
    };

    const overlappingOverride =
      await tx.serviceAreaOverride.findFirst({
        where,
        select: { id: true },
      });

    if (overlappingOverride) {
      throw new ConflictException(
        'Another override already exists during this time period.',
      );
    }

    return tx.serviceAreaOverride.create({
      data,
    });
  });
}

async updateWithOverlapCheck(
  serviceAreaId: string,
  overrideId: string,
  data: Prisma.ServiceAreaOverrideUpdateInput,
  startsAt: Date,
  endsAt: Date | null,
) {
  return this.prisma.$transaction(async (tx) => {
    // Lock this service area while checking and updating.
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${serviceAreaId}, 0)
      )
    `;

    const existingOverride =
      await tx.serviceAreaOverride.findFirst({
        where: {
          id: overrideId,
          serviceAreaId,
        },
        select: { id: true },
      });

    if (!existingOverride) {
      throw new NotFoundException(
        'Service area override not found.',
      );
    }

    const where: Prisma.ServiceAreaOverrideWhereInput = {
      serviceAreaId,
      id: { not: overrideId },
      ...(endsAt ? { startsAt: { lt: endsAt } } : {}),
      OR: [
        { endsAt: null },
        { endsAt: { gt: startsAt } },
      ],
    };

    const overlappingOverride =
      await tx.serviceAreaOverride.findFirst({
        where,
        select: { id: true },
      });

    if (overlappingOverride) {
      throw new ConflictException(
        'Another override already exists during this time period.',
      );
    }

    return tx.serviceAreaOverride.update({
      where: { id: overrideId },
      data,
    });
  });
}

async delete(serviceAreaId: string, overrideId: string) {
  return this.prisma.serviceAreaOverride.deleteMany({
    where: {
      id: overrideId,
      serviceAreaId,
    },
  });
}
}