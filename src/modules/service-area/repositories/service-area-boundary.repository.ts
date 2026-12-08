import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { GeoJSONMultiPolygon } from '../interfaces/geojson.interface';

@Injectable()
export class ServiceAreaBoundaryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async transaction<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(callback, {
      maxWait: 10000,
      timeout: 30000,
    });
  }

  async findForBoundaryUpdate(tx: Prisma.TransactionClient, id: string) {
    const result = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT
        id,
        status::text AS status
      FROM service_areas
      WHERE id = ${id}::uuid
        AND "deletedAt" IS NULL
      FOR UPDATE
    `;

    return result[0] ?? null;
  }

  async validateBoundary(
    tx: Prisma.TransactionClient,
    boundary: GeoJSONMultiPolygon,
  ) {
    const geoJson = JSON.stringify(boundary);

    const result = await tx.$queryRaw<
      {
        isValid: boolean;
        isEmpty: boolean;
        reason: string;
      }[]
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

  async getNextBoundaryVersion(
    tx: Prisma.TransactionClient,
    serviceAreaId: string,
  ): Promise<number> {
    const result = await tx.$queryRaw<{ nextVersion: number }[]>`
      SELECT
        (COALESCE(MAX(version), 0) + 1)::int AS "nextVersion"
      FROM service_area_boundary_history
      WHERE "serviceAreaId" = ${serviceAreaId}::uuid
    `;

    return result[0].nextVersion;
  }

  async updateBoundary(
    tx: Prisma.TransactionClient,
    data: {
      id: string;
      boundary: GeoJSONMultiPolygon;
      timezone: string;
    },
  ) {
    const geoJson = JSON.stringify(data.boundary);

    const result = await tx.$queryRaw<
      {
        id: string;
        code: string;
        name: string;
        timezone: string;
        status: string;
        updatedAt: Date;
        boundary: object;
      }[]
    >`
      UPDATE service_areas
      SET
        boundary = ST_SetSRID(
          ST_GeomFromGeoJSON(${geoJson}),
          4326
        )::geometry(MultiPolygon, 4326),
        timezone = ${data.timezone},
        "updatedAt" = NOW()
      WHERE id = ${data.id}::uuid
        AND "deletedAt" IS NULL
      RETURNING
        id,
        code,
        name,
        timezone,
        status::text AS status,
        "updatedAt",
        ST_AsGeoJSON(boundary)::json AS boundary
    `;

    return result[0] ?? null;
  }

  async createBoundaryHistoryVersion(
    tx: Prisma.TransactionClient,
    data: {
      serviceAreaId: string;
      boundary: GeoJSONMultiPolygon;
      version: number;
      changeReason: string;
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
        "changeReason",
        "changedById"
      )
      VALUES (
        gen_random_uuid(),
        ${data.serviceAreaId}::uuid,
        ${data.version},
        ${geoJson}::jsonb,
        ${data.changeReason},
        ${data.adminId}::uuid
      )
    `;
  }

  async findBoundaryHistory(
    serviceAreaId: string,
    page: number,
    limit: number,
  ) {
    const skip = (page - 1) * limit;

    return this.prisma.$transaction(async (tx) => {
      const items = await tx.serviceAreaBoundaryHistory.findMany({
        where: {
          serviceAreaId,
        },
        orderBy: {
          version: 'desc',
        },
        skip,
        take: limit,
        select: {
          id: true,
          serviceAreaId: true,
          version: true,
          boundaryGeoJson: true,
          changeReason: true,
          changedById: true,
          createdAt: true,
        },
      });

      const totalItems = await tx.serviceAreaBoundaryHistory.count({
        where: {
          serviceAreaId,
        },
      });

      return { items, totalItems };
    });
  }

  async findForHistory(id: string) {
    return this.prisma.serviceArea.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
      },
    });
  }

  async findBoundaryVersion(
  serviceAreaId: string,
  version: number,
) {
  return this.prisma.serviceAreaBoundaryHistory.findFirst({
    where: {
      serviceAreaId,
      version,
      serviceArea: {
        deletedAt: null,
      },
    },
    select: {
      id: true,
      serviceAreaId: true,
      version: true,
      boundaryGeoJson: true,
      changeReason: true,
      changedById: true,
      createdAt: true,
    },
  });
}

async findCurrentBoundary(id: string) {
  const result = await this.prisma.$queryRaw<
    {
      id: string;
      code: string;
      name: string;
      boundary: object;
      timezone: string;
      updatedAt: Date;
    }[]
  >`
    SELECT
      id,
      code,
      name,
      ST_AsGeoJSON(boundary)::json AS boundary,
      timezone,
      "updatedAt"
    FROM service_areas
    WHERE id = ${id}::uuid
      AND "deletedAt" IS NULL
    LIMIT 1
  `;

  return result[0] ?? null;
}

}
