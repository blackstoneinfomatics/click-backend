import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { VehicleMasterStatus } from '@prisma/client';

import {
  createPaginatedResult,
  getPagination,
} from '@/common/utils/pagination.util';

import { CreateVehicleDocumentTypeDto } from '../dto/vehicle-document-type/create-vehicle-document-type.dto';
import { GetVehicleDocumentTypesDto } from '../dto/vehicle-document-type/get-vehicle-document-types.dto';
import { UpdateVehicleDocumentTypeDto } from '../dto/vehicle-document-type/update-vehicle-document-type.dto';
import { UpdateVehicleDocumentTypeStatusDto } from '../dto/vehicle-document-type/update-vehicle-document-type-status.dto';

import { VehicleDocumentTypeRepository } from '../repositories/vehicle-document-type.repository';

@Injectable()
export class VehicleDocumentTypeService {
  constructor(
    private readonly vehicleDocumentTypeRepository: VehicleDocumentTypeRepository,
  ) {}

  async create(dto: CreateVehicleDocumentTypeDto, userId: string) {
    const name = dto.name.trim();
    const code = dto.code.trim().toUpperCase();

    const existingName =
      await this.vehicleDocumentTypeRepository.findByName(name);

    if (existingName) {
      throw new ConflictException(
        'Vehicle document type name already exists.',
      );
    }

    const existingCode =
      await this.vehicleDocumentTypeRepository.findByCode(code);

    if (existingCode) {
      throw new ConflictException(
        'Vehicle document type code already exists.',
      );
    }

    return this.vehicleDocumentTypeRepository.create({
      name,
      code,
      description: dto.description?.trim() || null,
      isMandatory: dto.isMandatory ?? true,
      requiresExpiry: dto.requiresExpiry ?? false,
      status: VehicleMasterStatus.ACTIVE,
      createdById: userId,
    });
  }

  async findAll(query: GetVehicleDocumentTypesDto) {
    const { skip, take } = getPagination(query);

    const [items, totalItems] =
      await this.vehicleDocumentTypeRepository.findAll(
        query,
        skip,
        take,
      );

    return createPaginatedResult(
      items,
      totalItems,
      query.page,
      query.limit,
    );
  }

  async findById(id: string) {
    const documentType =
      await this.vehicleDocumentTypeRepository.findById(id);

    if (!documentType) {
      throw new NotFoundException(
        'Vehicle document type not found.',
      );
    }

    return documentType;
  }

  async update(
    id: string,
    dto: UpdateVehicleDocumentTypeDto,
    userId: string,
  ) {
    const existing = await this.findById(id);

    if (dto.name !== undefined) {
      const name = dto.name.trim();

      if (!name) {
        throw new BadRequestException(
          'Document type name cannot be empty.',
        );
      }

      const existingName =
        await this.vehicleDocumentTypeRepository.findByName(
          name,
          id,
        );

      if (existingName) {
        throw new ConflictException(
          'Vehicle document type name already exists.',
        );
      }
    }

    return this.vehicleDocumentTypeRepository.update(id, {
      ...(dto.name !== undefined && {
        name: dto.name.trim(),
      }),

      ...(dto.description !== undefined && {
        description: dto.description.trim() || null,
      }),

      ...(dto.isMandatory !== undefined && {
        isMandatory: dto.isMandatory,
      }),

      ...(dto.requiresExpiry !== undefined && {
        requiresExpiry: dto.requiresExpiry,
      }),

      updatedById: userId,
    });
  }

  async updateStatus(
    id: string,
    dto: UpdateVehicleDocumentTypeStatusDto,
    userId: string,
  ) {
    const existing = await this.findById(id);

    if (existing.status === dto.status) {
      throw new BadRequestException(
        `Vehicle document type is already ${dto.status.toLowerCase()}.`,
      );
    }

    return this.vehicleDocumentTypeRepository.updateStatus(
      id,
      dto.status,
      userId,
    );
  }

  async softDelete(id: string, userId: string) {
    await this.findById(id);

    return this.vehicleDocumentTypeRepository.softDelete(
      id,
      userId,
    );
  }
}