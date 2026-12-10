import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { VehicleMasterStatus } from '@prisma/client';

import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetVehicleDocumentTypesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  search?: string;

  @IsOptional()
  @IsEnum(VehicleMasterStatus)
  status?: VehicleMasterStatus;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  requiresExpiry?: boolean;

  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'name', 'code'])
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'code';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}