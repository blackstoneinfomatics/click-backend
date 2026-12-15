import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserAddress } from '@prisma/client';

import { UserAddressRepository } from '../repositories/user-address.repository';
import { CreateAddressDto } from '../dto/address/create-address.dto';
import { UpdateAddressDto } from '../dto/address/update-address.dto';
import { GetAddressesDto } from '../dto/address/get-addresses.dto';

@Injectable()
export class UserAddressService {
  constructor(
    private readonly userAddressRepository: UserAddressRepository,
  ) {}

  // ==========================================
  // CREATE ADDRESS
  // ==========================================

  async create(userId: string, dto: CreateAddressDto) {
    this.validateCoordinatePair(dto.latitude, dto.longitude);

    const address = await this.userAddressRepository.create(userId, {
      ...dto,
      country: dto.country.toUpperCase(),
      isDefault: dto.isDefault ?? false,
      isActive: true,
    });

    return this.formatAddress(address);
  }

  // ==========================================
  // GET ALL ADDRESSES
  // ==========================================

  async findAll(userId: string, query: GetAddressesDto) {
    const result = await this.userAddressRepository.findAll(
      userId,
      query,
    );

    return {
      ...result,
      items: result.items.map((address) =>
        this.formatAddress(address),
      ),
    };
  }

  // ==========================================
  // GET ADDRESS BY ID
  // ==========================================

  async findOne(userId: string, addressId: string) {
    const address = await this.userAddressRepository.findById(
      addressId,
      userId,
    );

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return this.formatAddress(address);
  }

  // ==========================================
  // UPDATE ADDRESS
  // ==========================================

  async update(
    userId: string,
    addressId: string,
    dto: UpdateAddressDto,
  ) {
    const existingAddress =
      await this.userAddressRepository.findById(
        addressId,
        userId,
      );

    if (!existingAddress) {
      throw new NotFoundException('Address not found');
    }

    // Validate the final coordinate combination.
    const latitude =
      dto.latitude !== undefined
        ? dto.latitude
        : existingAddress.latitude?.toNumber() ?? null;

    const longitude =
      dto.longitude !== undefined
        ? dto.longitude
        : existingAddress.longitude?.toNumber() ?? null;

    this.validateCoordinatePair(latitude, longitude);

    const updatedAddress =
      await this.userAddressRepository.update(
        addressId,
        userId,
        {
          ...dto,
          ...(dto.country && {
            country: dto.country.toUpperCase(),
          }),
        },
      );

    if (!updatedAddress) {
      throw new NotFoundException('Address not found');
    }

    return this.formatAddress(updatedAddress);
  }

  // ==========================================
  // SET DEFAULT ADDRESS
  // ==========================================

  async setDefault(userId: string, addressId: string) {
    const address = await this.userAddressRepository.setDefault(
      addressId,
      userId,
    );

    if (!address) {
      throw new NotFoundException(
        'Address not found or address is inactive',
      );
    }

    return this.formatAddress(address);
  }

  // ==========================================
  // DELETE ADDRESS (SOFT DELETE)
  // ==========================================

  async remove(userId: string, addressId: string) {
    const result = await this.userAddressRepository.softDelete(
      addressId,
      userId,
    );

    if (result.count === 0) {
      throw new NotFoundException('Address not found');
    }

    return {
      message: 'Address deleted successfully',
    };
  }

  // ==========================================
  // VALIDATE COORDINATES
  // ==========================================

  private validateCoordinatePair(
    latitude?: number | null,
    longitude?: number | null,
  ): void {
    const hasLatitude = latitude !== undefined && latitude !== null;
    const hasLongitude = longitude !== undefined && longitude !== null;

    if (hasLatitude !== hasLongitude) {
      throw new BadRequestException(
        'Latitude and longitude must be provided together',
      );
    }
  }

  // ==========================================
  // FORMAT ADDRESS RESPONSE
  // ==========================================

  private formatAddress(address: UserAddress) {
    return {
      id: address.id,
      userId: address.userId,
      addressType: address.addressType,
      label: address.label,
      contactName: address.contactName,
      contactPhone: address.contactPhone,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      landmark: address.landmark,
      city: address.city,
      state: address.state,
      country: address.country,
      postalCode: address.postalCode,
      latitude: address.latitude?.toNumber() ?? null,
      longitude: address.longitude?.toNumber() ?? null,
      isDefault: address.isDefault,
      isActive: address.isActive,
      createdAt: address.createdAt,
      updatedAt: address.updatedAt,
    };
  }
}