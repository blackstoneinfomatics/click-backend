
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateVehicleModelDto {
  @ApiProperty({ example: 'Camry' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({
    example: 'Toyota midsize sedan',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: 'vehicle-make-uuid' })
  @IsUUID()
  vehicleMakeId!: string;

  @ApiProperty({ example: 'vehicle-type-uuid' })
  @IsUUID()
  vehicleTypeId!: string;
}
