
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

import { VehicleModelRepository } from '../repositories/vehicle-model.repository';

import { CreateVehicleModelDto } from '../dto/vehicle-model/create-vehicle-model.dto';
import { GetVehicleModelsDto } from '../dto/vehicle-model/get-vehicle-models.dto';
import { UpdateVehicleModelDto } from '../dto/vehicle-model/update-vehicle-model.dto';
import { UpdateVehicleModelStatusDto } from '../dto/vehicle-model/update-vehicle-model-status.dto';

import { createPaginatedResult, getPagination } from '@/common/utils/pagination.util';

@Injectable()
export class VehicleModelService {
  constructor(
    private readonly vehicleModelRepository: VehicleModelRepository,
  ) {}

  private generateCode(name: string): string {
    return name
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  private async getModelOrFail(id: string) {
    const model = await this.vehicleModelRepository.findById(id);

    if (!model) {
      throw new NotFoundException('Vehicle model not found');
    }

    return model;
  }

  private async validateMakeAndType(
    vehicleMakeId: string,
    vehicleTypeId: string,
  ) {
    const [make, type] = await Promise.all([
      this.vehicleModelRepository.findActiveMake(vehicleMakeId),
      this.vehicleModelRepository.findActiveType(vehicleTypeId),
    ]);

    if (!make) {
      throw new BadRequestException(
        'Vehicle make not found or inactive',
      );
    }

    if (!type) {
      throw new BadRequestException(
        'Vehicle type not found or inactive',
      );
    }
  }

  private handlePrismaError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException(
        'Vehicle model name or code already exists for this make',
      );
    }

    throw error;
  }

  async create(dto: CreateVehicleModelDto) {
    const name = dto.name.trim();
    const code = this.generateCode(name);

    if (!code) {
      throw new BadRequestException('Invalid vehicle model name');
    }

    await this.validateMakeAndType(
      dto.vehicleMakeId,
      dto.vehicleTypeId,
    );

    const existingName =
      await this.vehicleModelRepository.findByName(
        dto.vehicleMakeId,
        name,
      );

    if (existingName) {
      throw new ConflictException(
        'Vehicle model name already exists for this make',
      );
    }

    const existingCode =
      await this.vehicleModelRepository.findByCode(
        dto.vehicleMakeId,
        code,
      );

    if (existingCode) {
      throw new ConflictException(
        'Vehicle model code already exists for this make',
      );
    }

    try {
      return await this.vehicleModelRepository.create({
        name,
        code,
        description: dto.description,
        vehicleMakeId: dto.vehicleMakeId,
        vehicleTypeId: dto.vehicleTypeId,
        status: VehicleMasterStatus.ACTIVE,
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async findAll(query: GetVehicleModelsDto) {
    const { items, totalItems, page, limit } =
      await this.vehicleModelRepository.findAll(query);

    return createPaginatedResult(
      items,
      totalItems,
      page,
      limit,
    );
  }

  async findById(id: string) {
    return this.getModelOrFail(id);
  }

  async update(id: string, dto: UpdateVehicleModelDto) {
    const model = await this.getModelOrFail(id);

    if (Object.keys(dto).length === 0) {
      throw new BadRequestException(
        'At least one field is required to update',
      );
    }

    const vehicleMakeId =
      dto.vehicleMakeId ?? model.vehicleMakeId;

    const vehicleTypeId =
      dto.vehicleTypeId ?? model.vehicleTypeId;

    await this.validateMakeAndType(
      vehicleMakeId,
      vehicleTypeId,
    );

    const name = dto.name?.trim() ?? model.name;
    const code = dto.name
      ? this.generateCode(name)
      : model.code;

    if (!code) {
      throw new BadRequestException('Invalid vehicle model name');
    }

    const existingName =
      await this.vehicleModelRepository.findByName(
        vehicleMakeId,
        name,
      );

    if (existingName && existingName.id !== id) {
      throw new ConflictException(
        'Vehicle model name already exists for this make',
      );
    }

    const existingCode =
      await this.vehicleModelRepository.findByCode(
        vehicleMakeId,
        code,
      );

    if (existingCode && existingCode.id !== id) {
      throw new ConflictException(
        'Vehicle model code already exists for this make',
      );
    }

    const updateData: Prisma.VehicleModelUpdateInput = {
      name,
      code,
      ...(dto.description !== undefined && {
        description: dto.description,
      }),
      ...(dto.vehicleMakeId && {
        vehicleMake: {
          connect: { id: vehicleMakeId },
        },
      }),
      ...(dto.vehicleTypeId && {
        vehicleType: {
          connect: { id: vehicleTypeId },
        },
      }),
    };

    try {
      return await this.vehicleModelRepository.update(
        id,
        updateData,
      );
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async updateStatus(
    id: string,
    dto: UpdateVehicleModelStatusDto,
  ) {
    const model = await this.getModelOrFail(id);

    if (model.status === dto.status) {
      throw new BadRequestException(
        `Vehicle model is already ${dto.status.toLowerCase()}`,
      );
    }

    return this.vehicleModelRepository.updateStatus(
      id,
      dto.status,
    );
  }

  async softDelete(id: string) {
    await this.getModelOrFail(id);

    return this.vehicleModelRepository.softDelete(id);
  }

  async findByMake(
  makeId: string,
  query: GetVehicleModelsDto,
) {
  const make = await this.vehicleModelRepository.findActiveMake(makeId);

  if (!make) {
    throw new NotFoundException('Vehicle make not found or inactive.');
  }

  const { skip, take } = getPagination(query);

  const [models, totalItems] =
    await this.vehicleModelRepository.findByMake(
      makeId,
      query,
      skip,
      take,
    );

  return createPaginatedResult(
    models,
    totalItems,
    query.page,
    query.limit,
  );
}

async findByType(
  typeId: string,
  query: GetVehicleModelsDto,
) {
  const type = await this.vehicleModelRepository.findActiveType(typeId);

  if (!type) {
    throw new NotFoundException('Vehicle type not found or inactive.');
  }

  const { skip, take } = getPagination(query);

  const [models, totalItems] =
    await this.vehicleModelRepository.findByType(
      typeId,
      query,
      skip,
      take,
    );

  return createPaginatedResult(
    models,
    totalItems,
    query.page,
    query.limit,
  );
}
}
