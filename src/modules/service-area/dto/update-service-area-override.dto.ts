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

const timezonePattern = /(Z|[+-]\d{2}:\d{2})$/;

export class UpdateServiceAreaOverrideDto {
  @IsOptional()
  @IsEnum(ServiceAreaOverrideType)
  type?: ServiceAreaOverrideType;

  @IsOptional()
  @IsEnum(ServiceAreaOverrideSource)
  source?: ServiceAreaOverrideSource;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(timezonePattern, {
    message: 'startsAt must include a timezone.',
  })
  startsAt?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(timezonePattern, {
    message: 'endsAt must include a timezone.',
  })
  endsAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string | null;
}