
import { Injectable } from '@nestjs/common';
import { AddressType, Prisma } from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';
import { getPagination } from '@/common/utils/pagination.util';

import { GetAddressesDto } from '../dto/address/get-addresses.dto';

@Injectable()
export class UserAddressRepository {
  constructor(private readonly prisma: PrismaService) {}

  // --------------------------------------------------
  // FIND ALL USER ADDRESSES
  // --------------------------------------------------

  async findAll(userId: string, query: GetAddressesDto) {
    const {
      page,
      limit,
      search,
      addressType,
      isDefault,
      isActive,
      country,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = query;

    const where: Prisma.UserAddressWhereInput = {
      userId,
      deletedAt: null,

      ...(addressType && { addressType }),

      ...(isDefault !== undefined && {
        isDefault: isDefault === 'true',
      }),

      ...(isActive !== undefined && {
        isActive: isActive === 'true',
      }),

      ...(country && {
        country: country.toUpperCase(),
      }),

      ...(search && {
        OR: [
          {
            label: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            contactName: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            contactPhone: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            addressLine1: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            addressLine2: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            landmark: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            city: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            state: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            country: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            postalCode: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    const [items, totalItems] = await Promise.all([
      this.prisma.userAddress.findMany({
        where,
        ...getPagination(query),
        orderBy: {
          [sortBy]: sortOrder,
        } as Prisma.UserAddressOrderByWithRelationInput,
      }),

      this.prisma.userAddress.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
    };
  }

  // --------------------------------------------------
  // FIND ADDRESS BY ID
  // --------------------------------------------------

  async findById(id: string, userId: string) {
    return this.prisma.userAddress.findFirst({
      where: {
        id,
        userId,
        deletedAt: null,
      },
    });
  }

  // --------------------------------------------------
  // FIND DEFAULT ADDRESS
  // --------------------------------------------------

  async findDefault(userId: string, addressType: AddressType) {
    return this.prisma.userAddress.findFirst({
      where: {
        userId,
        addressType,
        isDefault: true,
        isActive: true,
        deletedAt: null,
      },
    });
  }

  // --------------------------------------------------
  // CREATE USER ADDRESS
  // --------------------------------------------------

  async create(
  userId: string,
  data: Omit<Prisma.UserAddressUncheckedCreateInput, 'userId'>,
) {
  if (data.isDefault && data.isActive !== false) {
    return this.prisma.$transaction(async (tx) => {
      await tx.userAddress.updateMany({
        where: {
          userId,
          addressType: data.addressType,
          isActive: true,
          deletedAt: null,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });

      return tx.userAddress.create({
        data: {
          ...data,
          userId,
        },
      });
    });
  }

  return this.prisma.userAddress.create({
    data: {
      ...data,
      userId,
    },
  });
}

// ==========================================
// CREATE ADDRESS WITH TRANSACTION
// ==========================================

async createWithTransaction(
  tx: Prisma.TransactionClient,
  userId: string,
  data: Omit<Prisma.UserAddressUncheckedCreateInput, 'userId'>,
) {
  if (data.isDefault && data.isActive !== false) {
    await tx.userAddress.updateMany({
      where: {
        userId,
        addressType: data.addressType,
        isActive: true,
        deletedAt: null,
        isDefault: true,
      },
      data: {
        isDefault: false,
      },
    });

    return tx.userAddress.create({
      data: {
        ...data,
        userId,
      },
    });
  }

  return tx.userAddress.create({
    data: {
      ...data,
      userId,
    },
  });
}

  // --------------------------------------------------
  // UPDATE USER ADDRESS
  // --------------------------------------------------

 async update(
  id: string,
  userId: string,
  data: Prisma.UserAddressUncheckedUpdateInput,
) {
  return this.prisma.$transaction(async (tx) => {
    const existing = await tx.userAddress.findFirst({
      where: {
        id,
        userId,
        deletedAt: null,
      },
    });

    if (!existing) {
      return null;
    }

    const updateData = {
      ...data,
      ...(data.isActive === false && {
        isDefault: false,
      }),
    };

    const newAddressType =
      (data.addressType as AddressType | undefined) ??
      existing.addressType;

    const shouldSetDefault =
      updateData.isActive !== false &&
      (
        data.isDefault === true ||
        (
          data.addressType !== undefined &&
          data.addressType !== existing.addressType &&
          existing.isDefault &&
          data.isDefault !== false
        )
      );

    if (shouldSetDefault) {
      await tx.userAddress.updateMany({
        where: {
          userId,
          addressType: newAddressType,
          id: { not: id },
          isActive: true,
          deletedAt: null,
          isDefault: true,
        },
        data: {
          isDefault: false,
        },
      });
    }

    return tx.userAddress.update({
      where: { id },
      data: updateData,
    });
  });
}

  // --------------------------------------------------
  // SET DEFAULT ADDRESS
  // --------------------------------------------------

  async setDefault(id: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const address = await tx.userAddress.findFirst({
        where: {
          id,
          userId,
          isActive: true,
          deletedAt: null,
        },
      });

      if (!address) {
        return null;
      }

      // Remove existing default for the same address type.

      await tx.userAddress.updateMany({
        where: {
          userId,
          addressType: address.addressType,
          deletedAt: null,
        },
        data: {
          isDefault: false,
        },
      });

      // Set selected address as default.

      return tx.userAddress.update({
        where: { id },
        data: {
          isDefault: true,
        },
      });
    });
  }

  // --------------------------------------------------
  // SOFT DELETE USER ADDRESS
  // --------------------------------------------------

  async softDelete(id: string, userId: string) {
    return this.prisma.userAddress.updateMany({
      where: {
        id,
        userId,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
        isActive: false,
        isDefault: false,
      },
    });
  }

  // --------------------------------------------------
  // COUNT USER ADDRESSES
  // --------------------------------------------------

  async countByUser(userId: string) {
    return this.prisma.userAddress.count({
      where: {
        userId,
        deletedAt: null,
      },
    });
  }

  // --------------------------------------------------
  // COUNT ADDRESSES BY TYPE
  // --------------------------------------------------

  async countByType(userId: string, addressType: AddressType) {
    return this.prisma.userAddress.count({
      where: {
        userId,
        addressType,
        deletedAt: null,
      },
    });
  }
}
