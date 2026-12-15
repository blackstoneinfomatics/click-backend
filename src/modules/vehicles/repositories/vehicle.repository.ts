
import { Injectable } from '@nestjs/common';
import {
  Prisma,
  VehicleApprovalStatus,
  VehicleMasterStatus,
  VehicleOwnerType,
  VehicleStatus,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';

import { GetAdminVehiclesDto } from '../dto/admin-vehicle/get-admin-vehicles.dto';
import { GetDriverVehiclesDto } from '../dto/driver-vehicle/get-driver-vehicles.dto';

const vehicleDetailsInclude = {
  vehicleModel: {
    include: {
      vehicleType: true,
      vehicleMake: true,
    },
  },
  owner: {
    select: {
      id: true,
      userCode: true,
      firstName: true,
      lastName: true,
      phoneNumber: true,
    },
  },
  createdBy: {
    select: {
      id: true,
      userCode: true,
      firstName: true,
      lastName: true,
    },
  },
  updatedBy: {
    select: {
      id: true,
      userCode: true,
      firstName: true,
      lastName: true,
    },
  },
} satisfies Prisma.VehicleInclude;

@Injectable()
export class VehicleRepository {
  constructor(private readonly prisma: PrismaService) {}

  // --------------------------------------------------
  // ADMIN - FIND ALL VEHICLES
  // --------------------------------------------------

  async findAllAdmin(query: GetAdminVehiclesDto) {
    const {
      page,
      limit,
      search,
      ownerType,
      approvalStatus,
      status,
      vehicleModelId,
      ownerUserId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.VehicleWhereInput = {
      deletedAt: null,

      ...(ownerType && { ownerType }),
      ...(approvalStatus && { approvalStatus }),
      ...(status && { status }),
      ...(vehicleModelId && { vehicleModelId }),
      ...(ownerUserId && { ownerUserId }),

      ...(search && {
        OR: [
          {
            registrationNumber: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            color: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            vehicleModel: {
              is: {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
          {
            vehicleModel: {
              is: {
                vehicleMake: {
                  is: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            },
          },
          {
            vehicleModel: {
              is: {
                vehicleType: {
                  is: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            },
          },
        ],
      }),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        ...getPagination(query),
        include: vehicleDetailsInclude,
        orderBy: {
          [sortBy]: sortOrder,
        } as Prisma.VehicleOrderByWithRelationInput,
      }),

      this.prisma.vehicle.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
    };
  }

  // --------------------------------------------------
  // DRIVER - FIND OWN VEHICLES
  // --------------------------------------------------

  async findAllDriver(
    userId: string,
    query: GetDriverVehiclesDto,
  ) {
    const {
      page,
      limit,
      search,
      approvalStatus,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.VehicleWhereInput = {
      deletedAt: null,
      ownerType: VehicleOwnerType.DRIVER,
      ownerUserId: userId,

      ...(approvalStatus && { approvalStatus }),
      ...(status && { status }),

      ...(search && {
        OR: [
          {
            registrationNumber: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            color: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            vehicleModel: {
              is: {
                name: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
          {
            vehicleModel: {
              is: {
                vehicleMake: {
                  is: {
                    name: {
                      contains: search,
                      mode: 'insensitive',
                    },
                  },
                },
              },
            },
          },
        ],
      }),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.vehicle.findMany({
        where,
        ...getPagination(query),
        include: vehicleDetailsInclude,
        orderBy: {
          [sortBy]: sortOrder,
        } as Prisma.VehicleOrderByWithRelationInput,
      }),

      this.prisma.vehicle.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
    };
  }

  // --------------------------------------------------
  // FIND VEHICLE BY ID
  // --------------------------------------------------

  async findById(id: string) {
    return this.prisma.vehicle.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // DRIVER - FIND OWN VEHICLE BY ID
  // --------------------------------------------------

  async findByIdForOwner(id: string, userId: string) {
    return this.prisma.vehicle.findFirst({
      where: {
        id,
        ownerType: VehicleOwnerType.DRIVER,
        ownerUserId: userId,
        deletedAt: null,
      },
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // FIND BY REGISTRATION NUMBER
  // --------------------------------------------------

  async findByRegistrationNumber(registrationNumber: string) {
    return this.prisma.vehicle.findUnique({
      where: {
        registrationNumber,
      },
    });
  }

  // --------------------------------------------------
  // FIND ACTIVE VEHICLE MODEL
  // --------------------------------------------------

  async findActiveVehicleModel(vehicleModelId: string) {
    return this.prisma.vehicleModel.findFirst({
      where: {
        id: vehicleModelId,
        status: VehicleMasterStatus.ACTIVE,
        deletedAt: null,

        vehicleMake: {
          is: {
            status: VehicleMasterStatus.ACTIVE,
            deletedAt: null,
          },
        },

        vehicleType: {
          is: {
            status: VehicleMasterStatus.ACTIVE,
            deletedAt: null,
          },
        },
      },
      include: {
        vehicleMake: true,
        vehicleType: true,
      },
    });
  }

  // --------------------------------------------------
  // CREATE VEHICLE
  // --------------------------------------------------

  async create(data: Prisma.VehicleUncheckedCreateInput) {
    return this.prisma.vehicle.create({
      data,
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // UPDATE VEHICLE
  // --------------------------------------------------

  async update(
    id: string,
    data: Prisma.VehicleUncheckedUpdateInput,
  ) {
    return this.prisma.vehicle.update({
      where: { id },
      data,
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // UPDATE VEHICLE APPROVAL
  // --------------------------------------------------

  async updateApproval(
    id: string,
    approvalStatus: VehicleApprovalStatus,
    updatedById: string,
  ) {
    return this.prisma.vehicle.update({
      where: { id },
      data: {
        approvalStatus,
        updatedById,
      },
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // UPDATE VEHICLE STATUS
  // --------------------------------------------------

  async updateStatus(
    id: string,
    status: VehicleStatus,
    updatedById: string,
  ) {
    return this.prisma.vehicle.update({
      where: { id },
      data: {
        status,
        updatedById,
      },
      include: vehicleDetailsInclude,
    });
  }

  // --------------------------------------------------
  // COUNT VEHICLES BY MODEL
  // --------------------------------------------------

  async countByModel(vehicleModelId: string) {
    return this.prisma.vehicle.count({
      where: {
        vehicleModelId,
        deletedAt: null,
      },
    });
  }

  // --------------------------------------------------
// FIND ELIGIBLE DRIVER PROFILE
// --------------------------------------------------

async findEligibleDriverProfile(userId: string) {
  return this.prisma.driverProfile.findFirst({
    where: {
      userId,
      driverCategory: 'SUBSCRIPTION_DRIVER',
      deletedAt: null,
    },
    select: {
      id: true,
      userId: true,
      driverCategory: true,
      employmentType: true,
      approvalStatus: true,
      eligibilityStatus: true,
    },
  });
}


  // Soft Delete Vehicle
  async softDelete(
    vehicleId: string,
    updatedById: string,
  ) {
    return this.prisma.vehicle.updateMany({
      where: {
        id: vehicleId,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
        status: VehicleStatus.INACTIVE,
        updatedById,
      },
    });
  }

}
