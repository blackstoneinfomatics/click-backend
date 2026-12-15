import {
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
  Matches,
} from 'class-validator';

export class VehicleRegistrationFieldsDto {
  @IsUUID()
  vehicleModelId!: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 20)
  @Matches(/^[A-Za-z0-9 -]+$/)
  registrationNumber!: string;

  @IsInt()
  @Min(1900)
  @Max(new Date().getFullYear() + 1)
  manufacturingYear!: number;

  @IsString()
  @IsNotEmpty()
  @Length(2, 50)
  color!: string;
}