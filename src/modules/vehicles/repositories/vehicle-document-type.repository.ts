import { Injectable } from '@nestjs/common';
import { Prisma, VehicleMasterStatus } from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';

import { GetVehicleDocumentTypesDto } from '../dto/vehicle-document-type/get-vehicle-document-types.dto';

@Injectable()
export class VehicleDocumentTypeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.VehicleDocumentTypeCreateInput) {
    return this.prisma.vehicleDocumentType.create({
      data,
    });
  }

  async findAll(
    query: GetVehicleDocumentTypesDto,
    skip: number,
    take: number,
  ) {
    const where: Prisma.VehicleDocumentTypeWhereInput = {
      deletedAt: null,

      ...(query.status && {
        status: query.status,
      }),

      ...(query.isMandatory !== undefined && {
        isMandatory: query.isMandatory,
      }),

      ...(query.requiresExpiry !== undefined && {
        requiresExpiry: query.requiresExpiry,
      }),

      ...(query.search && {
        OR: [
          {
            name: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
          {
            code: {
              contains: query.search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const orderBy: Prisma.VehicleDocumentTypeOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.vehicleDocumentType.findMany({
        where,
        skip,
        take,
        orderBy,
      }),

      this.prisma.vehicleDocumentType.count({
        where,
      }),
    ]);

    return [items, totalItems] as const;
  }

  async findById(id: string) {
    return this.prisma.vehicleDocumentType.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  async findByName(name: string, excludeId?: string) {
    return this.prisma.vehicleDocumentType.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        ...(excludeId && {
          NOT: {
            id: excludeId,
          },
        }),
      },
    });
  }

  async findByCode(code: string, excludeId?: string) {
    return this.prisma.vehicleDocumentType.findFirst({
      where: {
        code,
        ...(excludeId && {
          NOT: {
            id: excludeId,
          },
        }),
      },
    });
  }

  async update(
    id: string,
    data: Prisma.VehicleDocumentTypeUpdateInput,
  ) {
    return this.prisma.vehicleDocumentType.update({
      where: { id },
      data,
    });
  }

  async updateStatus(
    id: string,
    status: VehicleMasterStatus,
    updatedById: string,
  ) {
    return this.prisma.vehicleDocumentType.update({
      where: { id },
      data: {
        status,
        updatedById,
      },
    });
  }

  async softDelete(id: string, updatedById: string) {
    return this.prisma.vehicleDocumentType.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedById,
        status: VehicleMasterStatus.INACTIVE,
      },
    });
  }
}