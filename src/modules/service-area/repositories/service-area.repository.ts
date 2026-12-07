import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { GeoJSONMultiPolygon } from '../interfaces/geojson.interface';

@Injectable()
export class ServiceAreaRepository {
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
}