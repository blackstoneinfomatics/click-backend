import { IsEnum, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import {
  VehicleApprovalStatus,
  VehicleOwnerType,
  VehicleStatus,
} from '@prisma/client';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetAdminVehiclesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(VehicleOwnerType)
  ownerType?: VehicleOwnerType;

  @IsOptional()
  @IsEnum(VehicleApprovalStatus)
  approvalStatus?: VehicleApprovalStatus;

  @IsOptional()
  @IsEnum(VehicleStatus)
  status?: VehicleStatus;

  @IsOptional()
  @IsUUID()
  vehicleModelId?: string;

  @IsOptional()
  @IsUUID()
  ownerUserId?: string;

  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'registrationNumber', 'manufacturingYear'])
  sortBy?:
    'createdAt' | 'updatedAt' | 'registrationNumber' | 'manufacturingYear';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
