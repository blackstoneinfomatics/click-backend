import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import { AddressType } from '@prisma/client';
import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetAddressesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(AddressType)
  addressType?: AddressType;

  @IsOptional()
  @IsIn(['true', 'false'])
  isDefault?: string;

  @IsOptional()
  @IsIn(['true', 'false'])
  isActive?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsIn(['createdAt', 'updatedAt', 'city', 'country'])
  sortBy?: 'createdAt' | 'updatedAt' | 'city' | 'country';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}