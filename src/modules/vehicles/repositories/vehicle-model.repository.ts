import { Injectable } from '@nestjs/common';
import { Prisma, VehicleMasterStatus } from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';

import { GetVehicleModelsDto } from '../dto/vehicle-model/get-vehicle-models.dto';

@Injectable()
export class VehicleModelRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: GetVehicleModelsDto) {
    const {
      page,
      limit,
      search,
      status,
      vehicleMakeId,
      vehicleTypeId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.VehicleModelWhereInput = {
      deletedAt: null,

      ...(status && { status }),
      ...(vehicleMakeId && { vehicleMakeId }),
      ...(vehicleTypeId && { vehicleTypeId }),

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
      this.prisma.vehicleModel.findMany({
        where,
        ...getPagination(query),
        orderBy: {
          [sortBy]: sortOrder,
        },
        include: {
          vehicleMake: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          vehicleType: {
            select: {
              id: true,
              name: true,
              code: true,
              passengerCapacity: true,
            },
          },
        },
      }),

      this.prisma.vehicleModel.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
    };
  }

  async findById(id: string) {
    return this.prisma.vehicleModel.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        vehicleMake: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        vehicleType: {
          select: {
            id: true,
            name: true,
            code: true,
            passengerCapacity: true,
          },
        },
      },
    });
  }

  async findByName(vehicleMakeId: string, name: string) {
    return this.prisma.vehicleModel.findFirst({
      where: {
        vehicleMakeId,
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
    });
  }

  async findByCode(vehicleMakeId: string, code: string) {
    return this.prisma.vehicleModel.findFirst({
      where: {
        vehicleMakeId,
        code,
      },
    });
  }

  async findActiveMake(id: string) {
    return this.prisma.vehicleMake.findFirst({
      where: {
        id,
        status: VehicleMasterStatus.ACTIVE,
        deletedAt: null,
      },
    });
  }

  async findActiveType(id: string) {
    return this.prisma.vehicleType.findFirst({
      where: {
        id,
        status: VehicleMasterStatus.ACTIVE,
        deletedAt: null,
      },
    });
  }

  async create(data: Prisma.VehicleModelUncheckedCreateInput) {
    return this.prisma.vehicleModel.create({
      data,
      include: {
        vehicleMake: true,
        vehicleType: true,
      },
    });
  }

  async update(id: string, data: Prisma.VehicleModelUpdateInput) {
    return this.prisma.vehicleModel.update({
      where: { id },
      data,
      include: {
        vehicleMake: true,
        vehicleType: true,
      },
    });
  }

  async updateStatus(id: string, status: VehicleMasterStatus) {
    return this.prisma.vehicleModel.update({
      where: { id },
      data: { status },
    });
  }

  async softDelete(id: string) {
    return this.prisma.vehicleModel.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  async findByMake(
    makeId: string,
    query: GetVehicleModelsDto,
    skip: number,
    take: number,
  ) {
    const where: Prisma.VehicleModelWhereInput = {
      vehicleMakeId: makeId,
      deletedAt: null,
      ...(query.status && {
        status: query.status,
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

    const orderBy: Prisma.VehicleModelOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [models, totalItems] = await Promise.all([
      this.prisma.vehicleModel.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          vehicleMake: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          vehicleType: {
            select: {
              id: true,
              name: true,
              code: true,
              passengerCapacity: true,
            },
          },
        },
      }),
      this.prisma.vehicleModel.count({ where }),
    ]);

    return [models, totalItems] as const;
  }

  async findByType(
    typeId: string,
    query: GetVehicleModelsDto,
    skip: number,
    take: number,
  ) {
    const where: Prisma.VehicleModelWhereInput = {
      vehicleTypeId: typeId,
      deletedAt: null,
      ...(query.status && {
        status: query.status,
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

    const orderBy: Prisma.VehicleModelOrderByWithRelationInput = {
      [query.sortBy ?? 'createdAt']: query.sortOrder ?? 'desc',
    };

    const [models, totalItems] = await Promise.all([
      this.prisma.vehicleModel.findMany({
        where,
        skip,
        take,
        orderBy,
        include: {
          vehicleMake: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          vehicleType: {
            select: {
              id: true,
              name: true,
              code: true,
              passengerCapacity: true,
            },
          },
        },
      }),
      this.prisma.vehicleModel.count({ where }),
    ]);

    return [models, totalItems] as const;
  }
}
