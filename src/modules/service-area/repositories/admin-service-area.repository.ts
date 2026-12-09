import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { GeoJSONMultiPolygon } from '../interfaces/geojson.interface';
import { getPagination, createPaginatedResult } from '@/common/utils/pagination.util';
import { buildSortOrder } from '@/common/utils/sort.util';
import { QueryServiceAreaDto } from '../dto/query-service-area.dto';
import { OperatingHourItemDto } from '../dto/update-service-area-operating-hours.dto';

@Injectable()
export class AdminServiceAreaRepository {
  constructor(private readonly prisma: PrismaService) {}

  // Execute all create operations in one transaction.
  async transaction<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(callback, {
      maxWait: 10000,
      timeout: 30000,
    });
  }

  // Validate polygon using PostGIS.
  async validateBoundary(
    tx: Prisma.TransactionClient,
    boundary: GeoJSONMultiPolygon,
  ) {
    const geoJson = JSON.stringify(boundary);

    const result = await tx.$queryRaw<
      { isValid: boolean; isEmpty: boolean; reason: string }[]
    >`
      SELECT
        ST_IsValid(geom) AS "isValid",
        ST_IsEmpty(geom) AS "isEmpty",
        ST_IsValidReason(geom) AS reason
      FROM (
        SELECT ST_SetSRID(
          ST_GeomFromGeoJSON(${geoJson}),
          4326
        ) AS geom
      ) AS boundary
    `;

    return result[0];
  }

  // Get a representative point inside the polygon.
  async getBoundaryPoint(
    tx: Prisma.TransactionClient,
    boundary: GeoJSONMultiPolygon,
  ): Promise<{ latitude: number; longitude: number }> {
    const geoJson = JSON.stringify(boundary);

    const result = await tx.$queryRaw<
      { latitude: number; longitude: number }[]
    >`
      SELECT
        ST_Y(point)::float8 AS latitude,
        ST_X(point)::float8 AS longitude
      FROM (
        SELECT ST_PointOnSurface(
          ST_SetSRID(
            ST_GeomFromGeoJSON(${geoJson}),
            4326
          )
        ) AS point
      ) AS location
    `;

    if (!result[0]) {
      throw new Error('Unable to resolve polygon coordinates');
    }

    return result[0];
  }

  // Generate a unique service-area code for the geographic prefix.
  async generateServiceAreaCode(
    tx: Prisma.TransactionClient,
    prefix: string,
  ): Promise<string> {
    await tx.$executeRaw`
      SELECT pg_advisory_xact_lock(
        hashtextextended(${prefix}, 0)
      )
    `;

    const result = await tx.$queryRaw<
      { count: bigint }[]
    >`
      SELECT COUNT(*)::bigint AS count
      FROM service_areas
      WHERE "code" LIKE ${`${prefix}-%`}
    `;

    const nextNumber = Number(result[0]?.count ?? 0n) + 1;

    return `${prefix}-${String(nextNumber).padStart(3, '0')}`;
  }

  // Insert service area.
  async create(
    tx: Prisma.TransactionClient,
    data: {
      code: string;
      name: string;
      country: string;
      countryCode: string;
      state: string;
      stateCode: string;
      city: string;
      timezone: string;
      is24x7: boolean;
      adminId: string;
      boundary: GeoJSONMultiPolygon;
    },
  ) {
    const geoJson = JSON.stringify(data.boundary);

    const result = await tx.$queryRaw<
      {
        id: string;
        code: string;
        name: string;
        country: string;
        countryCode: string;
        state: string;
        stateCode: string;
        city: string;
        timezone: string;
        is24x7: boolean;
        status: string;
        createdAt: Date;
      }[]
    >`
      INSERT INTO service_areas (
        id,
        code,
        name,
        country,
        "countryCode",
        state,
        "stateCode",
        city,
        timezone,
        "is24x7",
        status,
        "createdById",
        boundary,
        "createdAt",
        "updatedAt"
      )
      VALUES (
        gen_random_uuid(),
        ${data.code},
        ${data.name},
        ${data.country},
        ${data.countryCode},
        ${data.state},
        ${data.stateCode},
        ${data.city},
        ${data.timezone},
        ${data.is24x7},
        'INACTIVE'::service_area_status,
        ${data.adminId}::uuid,
        ST_SetSRID(
          ST_GeomFromGeoJSON(${geoJson}),
          4326
        )::geometry(MultiPolygon, 4326),
        NOW(),
        NOW()
      )
      RETURNING
        id,
        code,
        name,
        country,
        "countryCode",
        state,
        "stateCode",
        city,
        timezone,
        "is24x7",
        status::text AS status,
        "createdAt"
    `;

    return result[0];
  }

  // Save initial polygon history.
  async createBoundaryHistory(
    tx: Prisma.TransactionClient,
    data: {
      serviceAreaId: string;
      boundary: GeoJSONMultiPolygon;
      adminId: string;
    },
  ): Promise<void> {
    const geoJson = JSON.stringify(data.boundary);

    await tx.$executeRaw`
      INSERT INTO service_area_boundary_history (
        id,
        "serviceAreaId",
        version,
        "boundaryGeoJson",
        "changedById"
      )
      VALUES (
        gen_random_uuid(),
        ${data.serviceAreaId}::uuid,
        1,
        ${geoJson}::jsonb,
        ${data.adminId}::uuid
      )
    `;
  }

  async findAll(query: QueryServiceAreaDto) {
  const {
    page,
    limit,
    search,
    status,
    countryCode,
    country,
    state,
    city,
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = query;

  const { skip, take } = getPagination(query);

  const where: Prisma.ServiceAreaWhereInput = {
    deletedAt: null,

    ...(status && { status }),

    ...(countryCode && { countryCode }),

    ...(country && {
      country: {
        contains: country,
        mode: 'insensitive',
      },
    }),

    ...(state && {
      state: {
        contains: state,
        mode: 'insensitive',
      },
    }),

    ...(city && {
      city: {
        contains: city,
        mode: 'insensitive',
      },
    }),

    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ],
    }),
  };

  const orderBy = buildSortOrder(
    sortBy,
    sortOrder,
    ['createdAt', 'updatedAt', 'name', 'code'] as const,
    'createdAt',
  );

  const [items, totalItems] = await this.prisma.$transaction([
    this.prisma.serviceArea.findMany({
      where,
      skip,
      take,
      orderBy,
      select: {
        id: true,
        code: true,
        name: true,
        country: true,
        countryCode: true,
        state: true,
        stateCode: true,
        city: true,
        timezone: true,
        is24x7: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    this.prisma.serviceArea.count({ where }),
  ]);

  return createPaginatedResult(items, totalItems, page, limit);
}

async findById(id: string) {
  const result = await this.prisma.$queryRaw<
    {
      id: string;
      code: string;
      name: string;
      country: string;
      countryCode: string;
      state: string;
      stateCode: string;
      city: string;
      timezone: string;
      is24x7: boolean;
      status: string;
      boundary: object;
      createdAt: Date;
      updatedAt: Date;
    }[]
  >`
    SELECT
      id,
      code,
      name,
      country,
      "countryCode",
      state,
      "stateCode",
      city,
      timezone,
      "is24x7",
      status::text AS status,
      ST_AsGeoJSON(boundary)::json AS boundary,
      "createdAt",
      "updatedAt"
    FROM service_areas
    WHERE id = ${id}::uuid
      AND "deletedAt" IS NULL
    LIMIT 1
  `;

  return result[0] ?? null;
}

async update(
  id: string,
  data: {
    name?: string;
    country?: string;
    countryCode?: string;
    state?: string;
    stateCode?: string;
    city?: string;
    is24x7?: boolean;
  },
) {
  return this.prisma.serviceArea.update({
    where: {
      id,
      deletedAt: null,
    },
    data,
    select: {
      id: true,
      code: true,
      name: true,
      country: true,
      countryCode: true,
      state: true,
      stateCode: true,
      city: true,
      timezone: true,
      is24x7: true,
      status: true,
      updatedAt: true,
    },
  });
}

async updateStatus(id: string, status: 'ACTIVE' | 'INACTIVE') {
  return this.prisma.$transaction(async (tx) => {
    const existing = await tx.$queryRaw<
      { id: string; status: string }[]
    >`
      SELECT id, status::text AS status
      FROM service_areas
      WHERE id = ${id}::uuid
        AND "deletedAt" IS NULL
      FOR UPDATE
    `;

    if (!existing.length) return null;

    if (existing[0].status === 'ARCHIVED') {
      return { archived: true };
    }

    if (existing[0].status === status) {
      return existing[0];
    }

    const updated = await tx.$queryRaw<
      { id: string; status: string; "updatedAt": Date }[]
    >`
      UPDATE service_areas
      SET status = ${status}::service_area_status,
          "updatedAt" = NOW()
      WHERE id = ${id}::uuid
        AND "deletedAt" IS NULL
      RETURNING id, status::text AS status, "updatedAt"
    `;

    return updated[0];
  });
}
async archive(id: string) {
  return this.prisma.$transaction(async (tx) => {
    const existing = await tx.$queryRaw<
      { id: string; status: string }[]
    >`
      SELECT id, status::text AS status
      FROM service_areas
      WHERE id = ${id}::uuid
        AND "deletedAt" IS NULL
      FOR UPDATE
    `;

    if (!existing.length) return null;

    const result = await tx.$queryRaw<
      { id: string; status: string; "deletedAt": Date }[]
    >`
      UPDATE service_areas
      SET status = 'ARCHIVED'::service_area_status,
          "deletedAt" = NOW(),
          "updatedAt" = NOW()
      WHERE id = ${id}::uuid
        AND "deletedAt" IS NULL
      RETURNING id, status::text AS status, "deletedAt"
    `;

    return result[0];
  });
}

async replaceOperatingHours(
  serviceAreaId: string,
  operatingHours: OperatingHourItemDto[],
) {
  return this.prisma.$transaction(async (tx) => {
    const area = await tx.serviceArea.findFirst({
      where: {
        id: serviceAreaId,
        deletedAt: null,
      },
      select: { id: true, status: true },
    });

    if (!area) return null;

    await tx.serviceAreaOperatingHour.deleteMany({
      where: { serviceAreaId },
    });

    await tx.serviceAreaOperatingHour.createMany({
      data: operatingHours.map((item) => ({
        serviceAreaId,
        dayOfWeek: item.dayOfWeek,
        isClosed: item.isClosed,
        openTime: item.isClosed ? null : item.openTime,
        closeTime: item.isClosed ? null : item.closeTime,
      })),
    });

    return tx.serviceAreaOperatingHour.findMany({
      where: { serviceAreaId },
      orderBy: { dayOfWeek: 'asc' },
    });
  });
}
}