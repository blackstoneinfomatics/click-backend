import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { ServiceAreaOperatingHoursRepository } from '../repositories/service-area-operating-hours.repository';
import { UpdateServiceAreaOperatingHoursDto } from '../dto/update-service-area-operating-hours.dto';

@Injectable()
export class ServiceAreaOperatingHoursService {
  constructor(
    private readonly operatingHoursRepository: ServiceAreaOperatingHoursRepository,
  ) {}

  async update(id: string, dto: UpdateServiceAreaOperatingHoursDto) {
    const days = dto.operatingHours.map((item) => item.dayOfWeek);

    if (new Set(days).size !== days.length) {
      throw new BadRequestException('Duplicate days are not allowed.');
    }

    for (const item of dto.operatingHours) {
      if (!item.isClosed) {
        if (!item.openTime || !item.closeTime) {
          throw new BadRequestException(
            `Opening and closing times are required for ${item.dayOfWeek}.`,
          );
        }

        if (item.openTime >= item.closeTime) {
          throw new BadRequestException(
            `Invalid operating hours for ${item.dayOfWeek}.`,
          );
        }
      }
    }

    const result = await this.operatingHoursRepository.upsertMany(
      id,
      dto.operatingHours,
    );

    if (!result) {
      throw new NotFoundException('Service area not found.');
    }

    return result;
  }

  async findAll(id: string) {
    const serviceArea = await this.operatingHoursRepository.findServiceArea(id);

    if (!serviceArea) {
      throw new NotFoundException('Service area not found.');
    }

    const operatingHours = await this.operatingHoursRepository.findAll(id);

    return {
      serviceArea: {
        id: serviceArea.id,
        name: serviceArea.name,
        timezone: serviceArea.timezone,
        is24x7: serviceArea.is24x7,
      },
      operatingHours: operatingHours.map((item) => ({
        id: item.id,
        dayOfWeek: item.dayOfWeek,
        isClosed: item.isClosed,
        openTime: item.openTime
          ? item.openTime.toISOString().substring(11, 16)
          : null,
        closeTime: item.closeTime
          ? item.closeTime.toISOString().substring(11, 16)
          : null,
      })),
    };
  }
}
