import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { ServiceAreaDay } from '@prisma/client';

@Injectable()
export class RiderServiceAreaRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveServiceAreaAtPoint(
    latitude: number,
    longitude: number,
  ) {
    const areas = await this.prisma.$queryRaw<
      {
        id: string;
        code: string;
        name: string;
        timezone: string;
        is24x7: boolean;
        status: string;
      }[]
    >`
      SELECT
        id,
        code,
        name,
        timezone,
        "is24x7",
        status
      FROM service_areas
      WHERE status = 'ACTIVE'::service_area_status
        AND "deletedAt" IS NULL
        AND boundary && ST_SetSRID(
          ST_MakePoint(${longitude}, ${latitude}),
          4326
        )
        AND ST_Covers(
          boundary,
          ST_SetSRID(
            ST_MakePoint(${longitude}, ${latitude}),
            4326
          )
        )
      LIMIT 1
    `;

    return areas[0] ?? null;
  }

  async findOperatingHour(
    serviceAreaId: string,
    dayOfWeek: ServiceAreaDay,
  ) {
    return this.prisma.serviceAreaOperatingHour.findUnique({
      where: {
        serviceAreaId_dayOfWeek: {
          serviceAreaId,
          dayOfWeek,
        },
      },
    });
  }

  async findActiveOverride(serviceAreaId: string, now: Date) {
    return this.prisma.serviceAreaOverride.findFirst({
      where: {
        serviceAreaId,
        startsAt: { lte: now },
        OR: [
          { endsAt: null },
          { endsAt: { gt: now } },
        ],
      },
      orderBy: {
        startsAt: 'desc',
      },
    });
  }
}