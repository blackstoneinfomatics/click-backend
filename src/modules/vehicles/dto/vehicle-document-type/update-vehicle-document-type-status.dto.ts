import { IsEnum } from 'class-validator';

import { VehicleMasterStatus } from '@prisma/client';

export class UpdateVehicleDocumentTypeStatusDto {
  @IsEnum(VehicleMasterStatus)
  status!: VehicleMasterStatus;
}