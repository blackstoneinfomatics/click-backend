
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { VehicleMasterStatus } from '@prisma/client';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetVehicleTypesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  search?: string;

  @IsOptional()
  @IsEnum(VehicleMasterStatus)
  status?: VehicleMasterStatus;

  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'name', 'code'])
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'code';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
