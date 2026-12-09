import {
  IsDateString,
  IsEnum,
  IsOptional,
} from 'class-validator';

import {
  ServiceAreaOverrideType,
  ServiceAreaOverrideSource,
} from '@prisma/client';

import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class ListServiceAreaOverridesDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ServiceAreaOverrideType)
  type?: ServiceAreaOverrideType;

  @IsOptional()
  @IsEnum(ServiceAreaOverrideSource)
  source?: ServiceAreaOverrideSource;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}