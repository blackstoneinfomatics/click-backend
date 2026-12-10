
import { IsEnum } from 'class-validator';
import { VehicleMasterStatus } from '@prisma/client';

export class UpdateVehicleModelStatusDto {
  @IsEnum(VehicleMasterStatus)
  status!: VehicleMasterStatus;
}
