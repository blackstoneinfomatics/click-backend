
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

const LOCAL_DATE_TIME_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

export class UpdateServiceAreaOverrideDto {
  @IsOptional()
  @IsEnum(ServiceAreaOverrideType)
  type?: ServiceAreaOverrideType;

  @IsOptional()
  @IsEnum(ServiceAreaOverrideSource)
  source?: ServiceAreaOverrideSource;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(LOCAL_DATE_TIME_PATTERN, {
    message: 'startsAt must be a local datetime without timezone offset (YYYY-MM-DDTHH:mm:ss).',
  })
  startsAt?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  @Matches(LOCAL_DATE_TIME_PATTERN, {
    message: 'endsAt must be a local datetime without timezone offset (YYYY-MM-DDTHH:mm:ss).',
  })
  endsAt?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string | null;
}
