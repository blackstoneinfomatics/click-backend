import { Injectable } from '@nestjs/common';
import {
  Prisma,
  PrismaClient,
  VehicleMasterStatus,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';
import { CreateVehicleTypeDto } from '../dto/vehicle-type/create-vehicle-type.dto';
import { GetVehicleTypesDto } from '../dto/vehicle-type/get-vehicle-types.dto';
import { UpdateVehicleTypeDto } from '../dto/vehicle-type/update-vehicle-type.dto';

@Injectable()
export class VehicleTypeRepository {
  constructor(private readonly prisma: PrismaService) {}

   async findAll(query: GetVehicleTypesDto) {
    const {
      page,
      limit,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.VehicleTypeWhereInput = {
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
      this.prisma.vehicleType.findMany({
        where,
        ...getPagination(query),
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),

      this.prisma.vehicleType.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
    };
  }

  
  async findById(id: string) {
    return this.prisma.vehicleType.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        passengerCapacity: true,
         imageFileId:true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async findByName(name: string, excludeId?: string) {
    return this.prisma.vehicleType.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        deletedAt: null,
        ...(excludeId && {
          id: { not: excludeId },
        }),
      },
    });
  }

  async findByCode(code: string, excludeId?: string) {
    return this.prisma.vehicleType.findFirst({
      where: {
        code,
        deletedAt: null,
        ...(excludeId && {
          id: { not: excludeId },
        }),
      },
    });
  }

  async create(
    data: CreateVehicleTypeDto & {
      code: string;
      createdById: string;
    },
  ) {
    return this.prisma.vehicleType.create({
      data: {
        ...data,
        status: VehicleMasterStatus.ACTIVE,
      },
    });
  }

  async update(
    id: string,
    data: UpdateVehicleTypeDto & {
      code?: string;
      updatedById: string;
    },
  ) {
    return this.prisma.vehicleType.update({
      where: { id },
      data,
    });
  }

  async updateStatus(
    id: string,
    status: VehicleMasterStatus,
    updatedById: string,
  ) {
    return this.prisma.vehicleType.update({
      where: { id },
      data: {
        status,
        updatedById,
      },
    });
  }

  async findActiveModelCount(vehicleTypeId: string) {
    return this.prisma.vehicleModel.count({
      where: {
        vehicleTypeId,
        status: VehicleMasterStatus.ACTIVE,
        deletedAt: null,
      },
    });
  }
}