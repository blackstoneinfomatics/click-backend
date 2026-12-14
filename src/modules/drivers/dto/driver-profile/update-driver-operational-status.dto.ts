import { IsEnum } from 'class-validator';
import { DriverOperationalStatus } from '@prisma/client';

export class UpdateDriverOperationalStatusDto {
  @IsEnum(DriverOperationalStatus)
  operationalStatus!: DriverOperationalStatus;
}