import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { VehicleMasterStatus } from '@prisma/client';

export class UpdateVehicleTypeStatusDto {
  @ApiProperty({
    enum: VehicleMasterStatus,
    example: VehicleMasterStatus.INACTIVE,
  })
  @IsEnum(VehicleMasterStatus)
  status!: VehicleMasterStatus;
}