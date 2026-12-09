import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '@/infrastructure/database/prisma.service';
import { OperatingHourItemDto } from '../dto/update-service-area-operating-hours.dto';

@Injectable()
export class ServiceAreaOperatingHoursRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toTimeDate(value?: string): Date | null {
    if (!value) return null;

    return new Date(`1970-01-01T${value}:00.000Z`);
  }

  async upsertMany(
    serviceAreaId: string,
    operatingHours: OperatingHourItemDto[],
  ) {
    return this.prisma.$transaction(async (tx) => {
      const areas = await tx.$queryRaw<{ id: string; is24x7: boolean }[]>`
        SELECT id, "is24x7"
        FROM service_areas
        WHERE id = ${serviceAreaId}::uuid
        AND "deletedAt" IS NULL
        FOR UPDATE
      `;

      const area = areas[0];

      if (!area) return null;

      if (area.is24x7) {
        throw new BadRequestException(
          'Operating hours cannot be configured for a 24/7 service area.',
        );
      }

      for (const item of operatingHours) {
        await tx.serviceAreaOperatingHour.upsert({
          where: {
            serviceAreaId_dayOfWeek: {
              serviceAreaId,
              dayOfWeek: item.dayOfWeek,
            },
          },
          create: {
            serviceAreaId,
            dayOfWeek: item.dayOfWeek,
            isClosed: item.isClosed,
            openTime: item.isClosed ? null : this.toTimeDate(item.openTime),
            closeTime: item.isClosed ? null : this.toTimeDate(item.closeTime),
          },
          update: {
            isClosed: item.isClosed,
            openTime: item.isClosed ? null : this.toTimeDate(item.openTime),
            closeTime: item.isClosed ? null : this.toTimeDate(item.closeTime),
          },
        });
      }

      return tx.serviceAreaOperatingHour.findMany({
        where: { serviceAreaId },
        orderBy: { dayOfWeek: 'asc' },
      });
    });
  }

  async findAll(serviceAreaId: string) {
    return this.prisma.serviceAreaOperatingHour.findMany({
      where: {
        serviceAreaId,
        serviceArea: {
          deletedAt: null,
        },
      },
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  async findServiceArea(id: string) {
    return this.prisma.serviceArea.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        timezone: true,
        is24x7: true,
      },
    });
  }
}
