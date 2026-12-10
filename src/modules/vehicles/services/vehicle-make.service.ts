
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  Prisma,
  VehicleMasterStatus,
} from '@prisma/client';

import { VehicleMakeRepository } from '../repositories/vehicle-make.repository';
import { CreateVehicleMakeDto } from '../dto/vehicle-make/create-vehicle-make.dto';
import { GetVehicleMakesDto } from '../dto/vehicle-make/get-vehicle-makes.dto';
import { UpdateVehicleMakeDto } from '../dto/vehicle-make/update-vehicle-make.dto';
import { UpdateVehicleMakeStatusDto } from '../dto/vehicle-make/update-vehicle-make-status.dto';
import { createPaginatedResult } from '@/common/utils/pagination.util';

@Injectable()
export class VehicleMakeService {
  constructor(
    private readonly vehicleMakeRepository: VehicleMakeRepository,
  ) {}

  private generateCode(name: string): string {
    return name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private async getMakeOrFail(id: string) {
    const make = await this.vehicleMakeRepository.findById(id);

    if (!make) {
      throw new NotFoundException('Vehicle make not found');
    }

    return make;
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Vehicle make name or code already exists',
      );
    }

    throw error;
  }

  async create(dto: CreateVehicleMakeDto, userId: string) {
    const name = dto.name.trim();
    const code = this.generateCode(name);

    if (!code) {
      throw new BadRequestException('Invalid vehicle make name');
    }

    const existingMake =
      await this.vehicleMakeRepository.findByName(name);

    if (existingMake) {
      throw new ConflictException(
        'Vehicle make name already exists',
      );
    }

    try {
      return await this.vehicleMakeRepository.create({
        name,
        code,
        description: dto.description,
        createdById: userId,
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async findAll(query: GetVehicleMakesDto) {
    const { items, totalItems, page, limit } =
      await this.vehicleMakeRepository.findAll(query);

    return createPaginatedResult(
      items,
      totalItems,
      page,
      limit,
    );
  }

  async findById(id: string) {
    return this.getMakeOrFail(id);
  }

  async update(
    id: string,
    dto: UpdateVehicleMakeDto,
    userId: string,
  ) {
    const make = await this.getMakeOrFail(id);

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'At least one field is required to update',
      );
    }

    const updateData: Prisma.VehicleMakeUpdateInput = {
      updatedById: userId,
    };

    if (dto.name !== undefined) {
      const name = dto.name.trim();

      if (name.toLowerCase() !== make.name.toLowerCase()) {
        const existingMake =
          await this.vehicleMakeRepository.findByName(name);

        if (existingMake && existingMake.id !== id) {
          throw new ConflictException(
            'Vehicle make name already exists',
          );
        }

        updateData.name = name;
        updateData.code = this.generateCode(name);
      }
    }

    if (dto.description !== undefined) {
      updateData.description = dto.description;
    }

    try {
      return await this.vehicleMakeRepository.update(
        id,
        updateData,
      );
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateVehicleMakeStatusDto,
    userId: string,
  ) {
    const make = await this.getMakeOrFail(id);

    if (make.status === dto.status) {
      throw new BadRequestException(
        `Vehicle make is already ${dto.status.toLowerCase()}`,
      );
    }

    if (dto.status === VehicleMasterStatus.INACTIVE) {
      const activeModels =
        await this.vehicleMakeRepository.countActiveModels(id);

      if (activeModels > 0) {
        throw new BadRequestException(
          'Cannot deactivate make while active vehicle models are associated with it',
        );
      }
    }

    return this.vehicleMakeRepository.updateStatus(
      id,
      dto.status,
      userId,
    );
  }

  async softDelete(id: string, userId: string) {
    const make = await this.getMakeOrFail(id);

    const activeModels =
      await this.vehicleMakeRepository.countActiveModels(id);

    if (activeModels > 0) {
      throw new BadRequestException(
        'Cannot delete make while active vehicle models are associated with it',
      );
    }

    if (make.deletedAt) {
      throw new BadRequestException(
        'Vehicle make is already deleted',
      );
    }

    return this.vehicleMakeRepository.softDelete(id, userId);
  }
}
