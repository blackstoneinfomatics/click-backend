
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import {
  DriverApprovalStatus,
  DriverCategory,
  DriverEligibilityStatus,
  DriverEmploymentType,
  DriverOnboardingStatus,
  DriverOperationalStatus,
} from '@prisma/client';

import { PaginationQueryDto } from '@/common/dto/pagination-query.dto';

export class GetDriverProfilesDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  search?: string;

  @IsOptional()
  @IsEnum(DriverCategory)
  driverCategory?: DriverCategory;

  @IsOptional()
  @IsEnum(DriverEmploymentType)
  employmentType?: DriverEmploymentType;

  @IsOptional()
  @IsEnum(DriverOnboardingStatus)
  onboardingStatus?: DriverOnboardingStatus;

  @IsOptional()
  @IsEnum(DriverApprovalStatus)
  approvalStatus?: DriverApprovalStatus;

  @IsOptional()
  @IsEnum(DriverOperationalStatus)
  operationalStatus?: DriverOperationalStatus;

  @IsOptional()
  @IsEnum(DriverEligibilityStatus)
  eligibilityStatus?: DriverEligibilityStatus;

  @IsOptional()
  @IsIn([
    'createdAt',
    'updatedAt',
    'employeeCode',
    'onboardingStatus',
    'approvalStatus',
  ])
  sortBy?:
    | 'createdAt'
    | 'updatedAt'
    | 'employeeCode'
    | 'onboardingStatus'
    | 'approvalStatus';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  sortOrder?: 'asc' | 'desc';
}
