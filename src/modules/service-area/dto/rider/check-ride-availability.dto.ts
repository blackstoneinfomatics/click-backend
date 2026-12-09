import {
  ArrayMaxSize,
  IsArray,
  IsLatitude,
  IsLongitude,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class LocationCoordinatesDto {
  @IsLatitude()
  latitude!: number;

  @IsLongitude()
  longitude!: number;
}

export class CheckRideAvailabilityDto {
  @ValidateNested()
  @Type(() => LocationCoordinatesDto)
  pickup!: LocationCoordinatesDto;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(2)
  @ValidateNested({ each: true })
  @Type(() => LocationCoordinatesDto)
  stops?: LocationCoordinatesDto[];

  @ValidateNested()
  @Type(() => LocationCoordinatesDto)
  dropoff!: LocationCoordinatesDto;
}