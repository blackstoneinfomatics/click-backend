import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import tzLookup from 'tz-lookup';

import { ServiceAreaBoundaryRepository } from '../repositories/service-area-boundary.repository';
import { UpdateServiceAreaBoundaryDto } from '../dto/update-service-area-boundary.dto';
import { validateMultiPolygon } from '../validators/geojson.validator';
import { createPaginatedResult } from '@/common/utils/pagination.util';
import { QueryBoundaryHistoryDto } from '../dto/query-boundary-history.dto';

@Injectable()
export class ServiceAreaBoundaryService {
  constructor(
    private readonly boundaryRepository: ServiceAreaBoundaryRepository,
  ) {}

  async updateBoundary(
    id: string,
    dto: UpdateServiceAreaBoundaryDto,
    adminId: string,
  ) {
    if (!adminId) {
      throw new BadRequestException('Admin ID is required.');
    }

    validateMultiPolygon(dto.boundary);

    try {
      return await this.boundaryRepository.transaction(async (tx) => {
        // 1. Lock and retrieve service area.
        const existing = await this.boundaryRepository.findForBoundaryUpdate(
          tx,
          id,
        );

        if (!existing) {
          throw new NotFoundException('Service area not found.');
        }

        if (existing.status === 'ARCHIVED') {
          throw new ConflictException(
            'Archived service areas cannot be updated.',
          );
        }

        // 2. Validate PostGIS geometry.
        const validation = await this.boundaryRepository.validateBoundary(
          tx,
          dto.boundary,
        );

        if (!validation.isValid || validation.isEmpty) {
          throw new BadRequestException(
            `Invalid service area boundary: ${validation.reason}`,
          );
        }

        // 3. Get a point inside the new polygon.
        const point = await this.boundaryRepository.getBoundaryPoint(
          tx,
          dto.boundary,
        );

        // 4. Resolve timezone.
        const timezone = tzLookup(point.latitude, point.longitude);

        // 5. Calculate next history version.
        const version = await this.boundaryRepository.getNextBoundaryVersion(
          tx,
          id,
        );

        // 6. Update current boundary.
        const updated = await this.boundaryRepository.updateBoundary(tx, {
          id,
          boundary: dto.boundary,
          timezone,
        });

        if (!updated) {
          throw new NotFoundException('Service area not found.');
        }

        // 7. Insert history.
        await this.boundaryRepository.createBoundaryHistoryVersion(tx, {
          serviceAreaId: id,
          boundary: dto.boundary,
          version,
          changeReason: dto.changeReason,
          adminId,
        });

        return {
          ...updated,
          boundaryVersion: version,
        };
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2010' &&
        (error.meta as { code?: string })?.code === '23P01'
      ) {
        throw new ConflictException(
          'Service area overlaps with an existing service area.',
        );
      }

      throw error;
    }
  }

  async findBoundaryHistory(
    serviceAreaId: string,
    query: QueryBoundaryHistoryDto,
  ) {
    const serviceArea =
      await this.boundaryRepository.findForHistory(serviceAreaId);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const { items, totalItems } =
      await this.boundaryRepository.findBoundaryHistory(
        serviceAreaId,
        query.page,
        query.limit,
      );

    return createPaginatedResult(items, totalItems, query.page, query.limit);
  }

  async findBoundaryVersion(
  serviceAreaId: string,
  version: number,
) {
  const serviceArea =
    await this.boundaryRepository.findForHistory(serviceAreaId);

  if (!serviceArea) {
    throw new NotFoundException('Service area not found.');
  }

  const history =
    await this.boundaryRepository.findBoundaryVersion(
      serviceAreaId,
      version,
    );

  if (!history) {
    throw new NotFoundException(
      'Boundary history version not found.',
    );
  }

  return history;
}
async findCurrentBoundary(id: string) {
  const serviceArea =
    await this.boundaryRepository.findCurrentBoundary(id);

  if (!serviceArea) {
    throw new NotFoundException('Service area not found.');
  }

  return serviceArea;
}

}
