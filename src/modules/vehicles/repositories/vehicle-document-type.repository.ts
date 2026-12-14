import { Injectable } from '@nestjs/common';
import { Prisma, VehicleMasterStatus } from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';

import { GetVehicleDocumentTypesDto } from '../dto/vehicle-document-type/get-vehicle-document-types.dto';

@Injectable()
export class VehicleDocumentTypeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.VehicleDocumentTypeCreateInput) {
    return this.prisma.vehicleDocumentType.create({
      data,
    });
  }

 async findAll(query: GetVehicleDocumentTypesDto) {
  const {
    page,
    limit,
    search,
    status,
    isMandatory,
    requiresExpiry,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const where: Prisma.VehicleDocumentTypeWhereInput = {
    deletedAt: null,

    ...(status && { status }),

    ...(isMandatory !== undefined && { isMandatory }),

    ...(requiresExpiry !== undefined && { requiresExpiry }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          code: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ],
    }),
  };

  const [items, totalItems] = await Promise.all([
    this.prisma.vehicleDocumentType.findMany({
      where,
      ...getPagination(query),
      orderBy: {
        [sortBy]: sortOrder,
      },
    }),

    this.prisma.vehicleDocumentType.count({ where }),
  ]);

  return { items, totalItems, page, limit };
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