import { IsEnum } from 'class-validator';
import { VehicleStatus } from '@prisma/client';

export class UpdateAdminVehicleStatusDto {
  @IsEnum(VehicleStatus)
  status!: VehicleStatus;
}