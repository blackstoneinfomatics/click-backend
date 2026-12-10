
import { Injectable } from '@nestjs/common';
import {
  Prisma,
  VehicleMasterStatus,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';
import { GetVehicleMakesDto } from '../dto/vehicle-make/get-vehicle-makes.dto';

@Injectable()
export class VehicleMakeRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: GetVehicleMakesDto) {
    const {
      page,
      limit,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.VehicleMakeWhereInput = {
      deletedAt: null,
      ...(status && { status }),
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
          {
            description: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.vehicleMake.findMany({
        where,
        ...getPagination(query),
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      this.prisma.vehicleMake.count({ where }),
    ]);

    return { items, totalItems, page, limit };
  }

  async findById(id: string) {
    return this.prisma.vehicleMake.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  // Include deleted records because database unique constraints
  // may reserve their names and codes.
  async findByName(name: string) {
    return this.prisma.vehicleMake.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
    });
  }

  async findByCode(code: string) {
    return this.prisma.vehicleMake.findUnique({
      where: { code },
    });
  }

  async create(data: {
    name: string;
    code: string;
    description?: string;
    createdById: string;
  }) {
    return this.prisma.vehicleMake.create({
      data: {
        name: data.name,
        code: data.code,
        description: data.description,
        status: VehicleMasterStatus.ACTIVE,
        createdById: data.createdById,
      },
    });
  }

  async update(
    id: string,
    data: Prisma.VehicleMakeUpdateInput,
  ) {
    return this.prisma.vehicleMake.update({
      where: { id },
      data,
    });
  }

  async updateStatus(
    id: string,
    status: VehicleMasterStatus,
    updatedById: string,
  ) {
    return this.prisma.vehicleMake.update({
      where: { id },
      data: {
        status,
        updatedById,
      },
    });
  }

  async softDelete(id: string, updatedById: string) {
    return this.prisma.vehicleMake.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        updatedById,
      },
    });
  }

  async countActiveModels(makeId: string): Promise<number> {
    return this.prisma.vehicleModel.count({
      where: {
        vehicleMakeId: makeId,
        status: VehicleMasterStatus.ACTIVE,
        deletedAt: null,
      },
    });
  }
}
