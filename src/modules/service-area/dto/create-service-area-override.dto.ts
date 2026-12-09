import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';

import {
  ServiceAreaOverrideType,
  ServiceAreaOverrideSource,
} from '@prisma/client';

export class CreateServiceAreaOverrideDto {
  @IsEnum(ServiceAreaOverrideType)
  type!: ServiceAreaOverrideType;

  @IsEnum(ServiceAreaOverrideSource)
  source!: ServiceAreaOverrideSource;

  @IsDateString({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/, {
    message: 'startsAt must include a timezone, such as Z or +05:30',
  })
  startsAt!: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(/(Z|[+-]\d{2}:\d{2})$/, {
    message: 'endsAt must include a timezone, such as Z or +05:30',
  })
  endsAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}