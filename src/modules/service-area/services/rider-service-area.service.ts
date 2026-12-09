
import { Injectable } from '@nestjs/common';
import { ServiceAreaDay } from '@prisma/client';

import { CheckRideAvailabilityDto } from '../dto/rider/check-ride-availability.dto';
import { RiderServiceAreaRepository } from '../repositories/rider-service-area.repository';

import {
  RideAvailabilityReason,
  RideLocationType,
} from '@/common/enums/rider-service-area.enum';

import {
  LocalTime,
  RideAvailabilityResult,
  RideLocation,
  RideLocationAvailability,
  ServiceAreaEvaluation,
} from '../interfaces/rider-service-area.interface';

@Injectable()
export class RiderServiceAreaService {
  constructor(
    private readonly repository: RiderServiceAreaRepository,
  ) {}

  async checkRideAvailability(
    dto: CheckRideAvailabilityDto,
  ): Promise<RideAvailabilityResult> {
    const locations: RideLocation[] = [
      {
        type: RideLocationType.PICKUP,
        index: 0,
        ...dto.pickup,
      },

      ...(dto.stops ?? []).map((stop, index): RideLocation => ({
        type: RideLocationType.STOP,
        index: index + 1,
        ...stop,
      })),

      {
        type: RideLocationType.DROPOFF,
        index: 0,
        ...dto.dropoff,
      },
    ];

    const results: RideLocationAvailability[] = [];

    for (const location of locations) {
      const serviceArea =
        await this.repository.findActiveServiceAreaAtPoint(
          location.latitude,
          location.longitude,
        );

      if (!serviceArea) {
        results.push({
          ...location,
          available: false,
          reason: RideAvailabilityReason.OUTSIDE_SERVICE_AREA,
          serviceArea: null,
        });

        continue;
      }

      const availability = await this.evaluateServiceArea(
        serviceArea,
      );

      results.push({
        ...location,
        available: availability.available,
        reason: availability.reason,
        serviceArea: {
          id: serviceArea.id,
          code: serviceArea.code,
          name: serviceArea.name,
        },
      });
    }

    const available = results.every(
      (item) => item.available,
    );

    return {
      available,
      message: available
        ? 'All ride locations are serviceable.'
        : 'One or more ride locations are not serviceable.',
      locations: results,
    };
  }

  private async evaluateServiceArea(serviceArea: {
    id: string;
    timezone: string;
    is24x7: boolean;
  }): Promise<ServiceAreaEvaluation> {
    const now = new Date();

    const override =
      await this.repository.findActiveOverride(
        serviceArea.id,
        now,
      );

    // CLOSED override takes priority over normal operating hours.
    if (override?.type === 'CLOSED') {
      return {
        available: false,
        reason: RideAvailabilityReason.CLOSED_OVERRIDE,
      };
    }

    // OPEN override allows service, but only for an active area.
    if (override?.type === 'OPEN') {
      return {
        available: true,
        reason: RideAvailabilityReason.OPEN_OVERRIDE,
      };
    }

    // 24x7 service area.
    if (serviceArea.is24x7) {
      return {
        available: true,
        reason: RideAvailabilityReason.AVAILABLE_24X7,
      };
    }

    // Get local time using the service area's timezone.
    const localTime = this.getLocalTime(
      now,
      serviceArea.timezone,
    );

    const dayOfWeek = this.getServiceAreaDay(
      localTime.weekday,
    );

    const operatingHour =
      await this.repository.findOperatingHour(
        serviceArea.id,
        dayOfWeek,
      );

    if (!operatingHour) {
      return {
        available: false,
        reason:
          RideAvailabilityReason.OPERATING_HOURS_NOT_CONFIGURED,
      };
    }

    if (
      operatingHour.isClosed ||
      !operatingHour.openTime ||
      !operatingHour.closeTime
    ) {
      return {
        available: false,
        reason: RideAvailabilityReason.OPERATING_DAY_CLOSED,
      };
    }

    // Operating hours are local wall-clock times.
    // Prisma Date @db.Time values are read using UTC components.
    const currentMinutes =
      localTime.hour * 60 + localTime.minute;

    const openMinutes =
      operatingHour.openTime.getUTCHours() * 60 +
      operatingHour.openTime.getUTCMinutes();

    const closeMinutes =
      operatingHour.closeTime.getUTCHours() * 60 +
      operatingHour.closeTime.getUTCMinutes();

    const isWithinHours =
      currentMinutes >= openMinutes &&
      currentMinutes < closeMinutes;

    return {
      available: isWithinHours,
      reason: isWithinHours
        ? RideAvailabilityReason.AVAILABLE
        : RideAvailabilityReason.OUTSIDE_OPERATING_HOURS,
    };
  }

  private getLocalTime(
    date: Date,
    timezone: string,
  ): LocalTime {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);

    const values = Object.fromEntries(
      parts.map((part) => [part.type, part.value]),
    );

    return {
      weekday: values.weekday,
      hour: Number(values.hour),
      minute: Number(values.minute),
    };
  }

  private getServiceAreaDay(
    weekday: string,
  ): ServiceAreaDay {
    const days: Record<string, ServiceAreaDay> = {
      Monday: ServiceAreaDay.MONDAY,
      Tuesday: ServiceAreaDay.TUESDAY,
      Wednesday: ServiceAreaDay.WEDNESDAY,
      Thursday: ServiceAreaDay.THURSDAY,
      Friday: ServiceAreaDay.FRIDAY,
      Saturday: ServiceAreaDay.SATURDAY,
      Sunday: ServiceAreaDay.SUNDAY,
    };

    return days[weekday];
  }
}
