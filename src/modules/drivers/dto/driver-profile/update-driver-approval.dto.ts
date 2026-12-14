import { IsEnum } from 'class-validator';
import { DriverApprovalStatus } from '@prisma/client';

export class UpdateDriverApprovalDto {
  @IsEnum(DriverApprovalStatus)
  approvalStatus!: DriverApprovalStatus;
}