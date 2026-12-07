import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { iso31661 } from 'iso-3166';
import tzLookup from 'tz-lookup';

import { ServiceAreaRepository } from './repositories/service-area.repository';
import { CreateServiceAreaDto } from './dto/create-service-area.dto';
import { GeoJSONMultiPolygon } from './interfaces/geojson.interface';
import { validateMultiPolygon } from './validators/geojson.validator';
import { generateCityCode } from './utils/city-code.util';

@Injectable()
export class ServiceAreaService {
  constructor(
    private readonly repository: ServiceAreaRepository,
  ) {}

  async create(dto: CreateServiceAreaDto, adminId: string) {
    if (!adminId) {
      throw new BadRequestException('Admin ID is required');
    }

    // 1. Validate request geometry structure.
    validateMultiPolygon(dto.boundary);

    // 2. Resolve country alpha-3 code.
    const countryCode = dto.countryCode.trim().toUpperCase();

    const country = iso31661.find(
      (item) =>
        item.alpha2 === countryCode &&
        item.state === 'assigned',
    );

    if (!country) {
      throw new BadRequestException('Invalid country code');
    }

    const cityCode = generateCityCode(dto.city);

    const stateCode = dto.stateCode.trim().toUpperCase();

    if (!/^[A-Z0-9]{2,10}$/.test(stateCode)) {
      throw new BadRequestException('Invalid state code');
    }

    const prefix = [
      country.alpha3,
      stateCode,
      cityCode,
    ].join('-');

    try {
      // 4. Execute all database operations atomically.
      return await this.repository.transaction(async (tx) => {
        // Validate geometry in PostGIS.
        const geometry =
          await this.repository.validateBoundary(
            tx,
            dto.boundary,
          );

        if (!geometry?.isValid || geometry.isEmpty) {
          throw new BadRequestException(
            `Invalid service area boundary: ${
              geometry?.reason ?? 'Empty or invalid geometry'
            }`,
          );
        }

        // Resolve timezone from a point inside the polygon.
        const point = await this.repository.getBoundaryPoint(
          tx,
          dto.boundary,
        );

        const timezone = tzLookup(
          point.latitude,
          point.longitude,
        );

        // Generate service area code.
        const code =
          await this.repository.generateServiceAreaCode(
            tx,
            prefix,
          );

        // Insert service area.
        const serviceArea = await this.repository.create(tx, {
          code,
          name: dto.name.trim(),
          country: dto.country.trim(),
          countryCode,
          state: dto.state.trim(),
          stateCode,
          city: dto.city.trim(),
          timezone,
          is24x7: dto.is24x7,
          adminId,
          boundary: dto.boundary,
        });

        // Save initial boundary history.
        await this.repository.createBoundaryHistory(tx, {
          serviceAreaId: serviceArea.id,
          boundary: dto.boundary,
          adminId,
        });

        return {
          ...serviceArea,
          boundaryVersion: 1,
        };
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }


  private handleDatabaseError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2010'
    ) {
      const meta = error.meta as
        | { code?: string }
        | undefined;

      if (meta?.code === '23P01') {
        throw new ConflictException(
          'Service area overlaps with an existing service area',
        );
      }
    }

    throw error;
  }
}