import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';

import { VehicleTypeRepository } from '../repositories/vehicle-type.repository';

import { CreateVehicleTypeDto } from '../dto/vehicle-type/create-vehicle-type.dto';
import { GetVehicleTypesDto } from '../dto/vehicle-type/get-vehicle-types.dto';
import { UpdateVehicleTypeDto } from '../dto/vehicle-type/update-vehicle-type.dto';
import { UpdateVehicleTypeStatusDto } from '../dto/vehicle-type/update-vehicle-type-status.dto';
import { createPaginatedResult } from '@/common/utils/pagination.util';
import { StorageService } from '@/infrastructure/storage/storage.service';
import { UploadedFile } from '@/infrastructure/storage/interfaces/storage.types';

@Injectable()
export class VehicleTypeService {
  constructor(
    private readonly vehicleTypeRepository: VehicleTypeRepository,
    private readonly storageService: StorageService,
  ) {}

  private generateCode(name: string): string {
    return name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Vehicle type name or code already exists.');
    }

    throw error;
  }

  async uploadImage(
  id: string,
  file: UploadedFile,
  userId: string,
) {
  const vehicleType = await this.vehicleTypeRepository.findById(id);

  if (!vehicleType) {
    throw new NotFoundException('Vehicle type not found.');
  }

  const storedFile = await this.storageService.upload(
    file,
    'vehicles/vehicle-types',
    userId,
  );

  try {
    const updatedVehicleType = await this.vehicleTypeRepository.update(
      id,
      {
        imageFileId: storedFile.id,
        updatedById: userId,
      },
    );

    // Remove previous image after successful replacement.
    if (vehicleType.imageFileId) {
      await this.storageService.deleteFileById(
        vehicleType.imageFileId,
      );
    }

    return updatedVehicleType;
  } catch (error) {
    // Clean up newly uploaded file if DB update fails.
    await this.storageService.deleteFileById(storedFile.id);
    throw error;
  }
}

  // CREATE VEHICLE TYPE
  async create(dto: CreateVehicleTypeDto, userId: string) {
    const code = this.generateCode(dto.name);

    const existingName = await this.vehicleTypeRepository.findByName(dto.name);

    if (existingName) {
      throw new ConflictException('Vehicle type name already exists.');
    }

    const existingCode = await this.vehicleTypeRepository.findByCode(code);

    if (existingCode) {
      throw new ConflictException('Vehicle type code already exists.');
    }

    try {
      return await this.vehicleTypeRepository.create({
        ...dto,
        code,
        createdById: userId,
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async findAll(query: GetVehicleTypesDto) {
    const { items, totalItems, page, limit } =
      await this.vehicleTypeRepository.findAll(query);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async findById(id: string) {
    const vehicleType = await this.vehicleTypeRepository.findById(id);

    if (!vehicleType) {
      throw new NotFoundException('Vehicle type not found');
    }

    return vehicleType;
  }

  // UPDATE VEHICLE TYPE
  async update(id: string, dto: UpdateVehicleTypeDto, userId: string) {
    const existingType = await this.vehicleTypeRepository.findById(id);

    if (!existingType) {
      throw new NotFoundException('Vehicle type not found.');
    }

    const updateData: UpdateVehicleTypeDto & {
      code?: string;
      updatedById: string;
    } = {
      updatedById: userId,
    };

    if (dto.name !== undefined) {
      const existingName = await this.vehicleTypeRepository.findByName(
        dto.name,
        id,
      );

      if (existingName) {
        throw new ConflictException('Vehicle type name already exists.');
      }

      const newCode = this.generateCode(dto.name);

      const existingCode = await this.vehicleTypeRepository.findByCode(
        newCode,
        id,
      );

      if (existingCode) {
        throw new ConflictException('Vehicle type code already exists.');
      }

      updateData.name = dto.name;
      updateData.code = newCode;
    }

    if (dto.description !== undefined) {
      updateData.description = dto.description;
    }

    if (dto.passengerCapacity !== undefined) {
      updateData.passengerCapacity = dto.passengerCapacity;
    }

    try {
      return await this.vehicleTypeRepository.update(id, updateData);
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  // ACTIVATE / DEACTIVATE VEHICLE TYPE
  async updateStatus(
    id: string,
    dto: UpdateVehicleTypeStatusDto,
    userId: string,
  ) {
    const existingType = await this.vehicleTypeRepository.findById(id);

    if (!existingType) {
      throw new NotFoundException('Vehicle type not found.');
    }

    if (existingType.status === dto.status) {
      throw new BadRequestException(
        `Vehicle type is already ${dto.status.toLowerCase()}.`,
      );
    }

    if (dto.status === 'INACTIVE') {
      const activeModelCount =
        await this.vehicleTypeRepository.findActiveModelCount(id);

      if (activeModelCount > 0) {
        throw new ConflictException(
          'Cannot deactivate this vehicle type because active vehicle models are assigned to it. Deactivate or reassign those models first.',
        );
      }
    }

    try {
      return await this.vehicleTypeRepository.updateStatus(
        id,
        dto.status,
        userId,
      );
    } catch (error) {
      this.handlePrismaError(error);
    }
  }
}
