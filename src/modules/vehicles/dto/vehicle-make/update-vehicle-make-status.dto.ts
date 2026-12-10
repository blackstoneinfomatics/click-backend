
import { IsEnum } from 'class-validator';
import { VehicleMasterStatus } from '@prisma/client';

export class UpdateVehicleMakeStatusDto {
  @IsEnum(VehicleMasterStatus)
  status!: VehicleMasterStatus;
}
