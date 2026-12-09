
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
import { UpdateServiceAreaOverrideDto } from '../dto/update-service-area-override.dto';
import { ListServiceAreaOverridesDto } from '../dto/list-service-area-overrides.dto';

import {
  getPagination,
  createPaginatedResult,
} from '@/common/utils/pagination.util';

import {
  localDateTimeToUtc,
  utcToLocalDateTime,
  localDateBoundaryToUtc,
} from '@/common/utils/timezone.util';

@Injectable()
export class ServiceAreaOverrideService {
  constructor(
    private readonly overrideRepository: ServiceAreaOverrideRepository,
  ) {}

  /**
   * Convert database override timestamps into
   * service-area local time for Admin UI.
   */
  private formatOverride(
    override: {
      startsAt: Date;
      endsAt: Date | null;
      [key: string]: any;
    },
    timezone: string,
  ) {
    return {
      ...override,
      timezone,
      startsAtLocal: utcToLocalDateTime(
        override.startsAt,
        timezone,
      ),
      endsAtLocal: override.endsAt
        ? utcToLocalDateTime(override.endsAt, timezone)
        : null,
    };
  }

  /**
   * Create service-area override.
   */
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

    // Convert service-area local time into UTC.
    const startsAt = localDateTimeToUtc(
      dto.startsAt,
      serviceArea.timezone,
    );

    const endsAt = dto.endsAt
      ? localDateTimeToUtc(
          dto.endsAt,
          serviceArea.timezone,
        )
      : null;

    if (endsAt && endsAt <= startsAt) {
      throw new BadRequestException(
        'End date must be later than start date.',
      );
    }

    if (
      dto.type === ServiceAreaOverrideType.OPEN &&
      serviceArea.status !== ServiceAreaStatus.ACTIVE
    ) {
      throw new BadRequestException(
        'Cannot create an OPEN override for an inactive service area.',
      );
    }

    const override =
      await this.overrideRepository.createWithOverlapCheck({
        serviceAreaId,
        type: dto.type,
        source: dto.source,
        startsAt,
        endsAt,
        reason: dto.reason ?? null,
        createdById: userId,
      });

    return this.formatOverride(
      override,
      serviceArea.timezone,
    );
  }

  /**
   * List service-area overrides.
   */
  async findAll(
    serviceAreaId: string,
    query: ListServiceAreaOverridesDto,
  ) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const fromDate = query.fromDate
      ? localDateBoundaryToUtc(
          query.fromDate,
          serviceArea.timezone,
          'start',
        )
      : undefined;

    const toDate = query.toDate
      ? localDateBoundaryToUtc(
          query.toDate,
          serviceArea.timezone,
          'end',
        )
      : undefined;

    if (fromDate && toDate && fromDate > toDate) {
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

    if (fromDate || toDate) {
      where.startsAt = {
        ...(fromDate && { gte: fromDate }),
        ...(toDate && { lte: toDate }),
      };
    }

    const [items, totalItems] = await Promise.all([
      this.overrideRepository.findMany(
        serviceAreaId,
        where,
        skip,
        take,
      ),
      this.overrideRepository.count(
        serviceAreaId,
        where,
      ),
    ]);

    const formattedItems = items.map((item) =>
      this.formatOverride(item, serviceArea.timezone),
    );

    return createPaginatedResult(
      formattedItems,
      totalItems,
      query.page,
      query.limit,
    );
  }

  /**
   * Get one override.
   */
  async findOne(
    serviceAreaId: string,
    overrideId: string,
  ) {
    const serviceArea =
      await this.overrideRepository.findServiceArea(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const override =
      await this.overrideRepository.findById(
        serviceAreaId,
        overrideId,
      );

    if (!override) {
      throw new NotFoundException(
        'Service area override not found.',
      );
    }

    return this.formatOverride(
      override,
      serviceArea.timezone,
    );
  }

  /**
   * Update override.
   */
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

    // Existing timestamps are already UTC.
    // Convert only newly supplied local datetime values.
    const startsAt =
      dto.startsAt !== undefined
        ? localDateTimeToUtc(
            dto.startsAt,
            serviceArea.timezone,
          )
        : existingOverride.startsAt;

    const endsAt =
      dto.endsAt !== undefined
        ? dto.endsAt === null
          ? null
          : localDateTimeToUtc(
              dto.endsAt,
              serviceArea.timezone,
            )
        : existingOverride.endsAt;

    if (endsAt && endsAt <= startsAt) {
      throw new BadRequestException(
        'End date must be later than start date.',
      );
    }

    const updatedType =
      dto.type ?? existingOverride.type;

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

    const updatedOverride =
      await this.overrideRepository.updateWithOverlapCheck(
        serviceAreaId,
        overrideId,
        data,
        startsAt,
        endsAt,
      );

    return this.formatOverride(
      updatedOverride,
      serviceArea.timezone,
    );
  }

  /**
   * Delete override.
   */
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

    const result =
      await this.overrideRepository.delete(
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
