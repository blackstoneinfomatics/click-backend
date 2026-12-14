import { IsEnum } from 'class-validator';
import { DriverEligibilityStatus } from '@prisma/client';

export class UpdateDriverEligibilityDto {
  @IsEnum(DriverEligibilityStatus)
  eligibilityStatus!: DriverEligibilityStatus;
}