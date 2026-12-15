import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { VehicleApprovalStatus, VehicleStatus } from '@prisma/client';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetDriverVehiclesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(VehicleApprovalStatus)
  approvalStatus?: VehicleApprovalStatus;

  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'registrationNumber', 'manufacturingYear'])
  sortBy?:
    'createdAt' | 'updatedAt' | 'registrationNumber' | 'manufacturingYear';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
