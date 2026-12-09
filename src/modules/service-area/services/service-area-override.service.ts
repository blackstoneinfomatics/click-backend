import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  Prisma,
  ServiceAreaOverrideType,
  ServiceAreaStatus,
} from '@prisma/client';

import { ServiceAreaOverrideRepository } from '../repositories/service-area-override.repository';
import { CreateServiceAreaOverrideDto } from '../dto/create-service-area-override.dto';
import {
  getPagination,
  createPaginatedResult,
} from '@/common/utils/pagination.util';
import { ListServiceAreaOverridesDto } from '../dto/list-service-area-overrides.dto';
import { UpdateServiceAreaOverrideDto } from '../dto/update-service-area-override.dto';

@Injectable()
export class ServiceAreaOverrideService {
  constructor(
    private readonly overrideRepository: ServiceAreaOverrideRepository,
  ) {}

  async create(
    serviceAreaId: string,
    dto: CreateServiceAreaOverrideDto,
    userId: string,
  ) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    if (serviceArea.status === ServiceAreaStatus.ARCHIVED) {
      throw new BadRequestException(
        'Cannot create an override for an archived service area.',
      );
    }

    const startsAt = new Date(dto.startsAt);
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : null;

    if (Number.isNaN(startsAt.getTime())) {
      throw new BadRequestException('Invalid start date.');
    }

    if (endsAt && Number.isNaN(endsAt.getTime())) {
      throw new BadRequestException('Invalid end date.');
    }

    if (endsAt && endsAt <= startsAt) {
      throw new BadRequestException('End date must be later than start date.');
    }

    if (
      dto.type === ServiceAreaOverrideType.OPEN &&
      serviceArea.status !== ServiceAreaStatus.ACTIVE
    ) {
      throw new BadRequestException(
        'Cannot create an OPEN override for an inactive service area.',
      );
    }

    const override = await this.overrideRepository.createWithOverlapCheck({
      serviceAreaId,
      type: dto.type,
      source: dto.source,
      startsAt,
      endsAt,
      reason: dto.reason ?? 'no reason provided',
      createdById: userId,
    });

    return override;
  }

  async findAll(serviceAreaId: string, query: ListServiceAreaOverridesDto) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    if (
      query.fromDate &&
      query.toDate &&
      new Date(query.fromDate) > new Date(query.toDate)
    ) {
      throw new BadRequestException(
        'fromDate must be earlier than or equal to toDate.',
      );
    }

    const { skip, take } = getPagination(query);

    const where: Prisma.ServiceAreaOverrideWhereInput = {};

    if (query.type) {
      where.type = query.type;
    }

    if (query.source) {
      where.source = query.source;
    }

    if (query.fromDate || query.toDate) {
      where.startsAt = {
        ...(query.fromDate && {
          gte: new Date(query.fromDate),
        }),
        ...(query.toDate && {
          lte: new Date(query.toDate),
        }),
      };
    }

    const [items, totalItems] = await Promise.all([
      this.overrideRepository.findMany(serviceAreaId, where, skip, take),
      this.overrideRepository.count(serviceAreaId, where),
    ]);

    return createPaginatedResult(items, totalItems, query.page, query.limit);
  }

  async findOne(serviceAreaId: string, overrideId: string) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const override = await this.overrideRepository.findById(
      serviceAreaId,
      overrideId,
    );

    if (!override) {
      throw new NotFoundException('Service area override not found.');
    }

    return override;
  }
  async update(
    serviceAreaId: string,
    overrideId: string,
    dto: UpdateServiceAreaOverrideDto,
  ) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const existingOverride = await this.overrideRepository.findById(
      serviceAreaId,
      overrideId,
    );

    if (!existingOverride) {
      throw new NotFoundException('Service area override not found.');
    }

    const startsAt =
      dto.startsAt !== undefined
        ? new Date(dto.startsAt)
        : existingOverride.startsAt;

    const endsAt =
      dto.endsAt !== undefined
        ? dto.endsAt === null
          ? null
          : new Date(dto.endsAt)
        : existingOverride.endsAt;

    if (
      Number.isNaN(startsAt.getTime()) ||
      (endsAt && Number.isNaN(endsAt.getTime()))
    ) {
      throw new BadRequestException('Invalid override timestamp.');
    }

    if (endsAt && endsAt <= startsAt) {
      throw new BadRequestException('End date must be later than start date.');
    }

    const updatedType = dto.type ?? existingOverride.type;

    if (
      updatedType === ServiceAreaOverrideType.OPEN &&
      serviceArea.status !== ServiceAreaStatus.ACTIVE
    ) {
      throw new BadRequestException(
        'Cannot create an OPEN override for an inactive service area.',
      );
    }

    const data: Prisma.ServiceAreaOverrideUpdateInput = {};

    if (dto.type !== undefined) {
      data.type = dto.type;
    }

    if (dto.source !== undefined) {
      data.source = dto.source;
    }

    if (dto.startsAt !== undefined) {
      data.startsAt = startsAt;
    }

    if (dto.endsAt !== undefined) {
      data.endsAt = endsAt;
    }

    if (dto.reason !== undefined) {
      data.reason = dto.reason;
    }

    return this.overrideRepository.updateWithOverlapCheck(
      serviceAreaId,
      overrideId,
      data,
      startsAt,
      endsAt,
    );
  }
  async remove(
  serviceAreaId: string,
  overrideId: string,
) {
  const serviceArea =
    await this.overrideRepository.findServiceArea(serviceAreaId);

  if (!serviceArea) {
    throw new NotFoundException('Service area not found.');
  }

  if (serviceArea.status === ServiceAreaStatus.ARCHIVED) {
    throw new BadRequestException(
      'Cannot delete overrides from an archived service area.',
    );
  }

  const existingOverride =
    await this.overrideRepository.findById(
      serviceAreaId,
      overrideId,
    );

  if (!existingOverride) {
    throw new NotFoundException(
      'Service area override not found.',
    );
  }

  const result = await this.overrideRepository.delete(
    serviceAreaId,
    overrideId,
  );

  if (result.count === 0) {
    throw new NotFoundException(
      'Service area override not found.',
    );
  }

  return {
    id: overrideId,
    deleted: true,
  };
}
}
