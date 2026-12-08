import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
} from 'class-validator';
import type { GeoJSONMultiPolygon } from '../interfaces/geojson.interface';

export class UpdateServiceAreaBoundaryDto {
  @IsObject()
  @IsNotEmpty()
  boundary!: GeoJSONMultiPolygon;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  changeReason!: string;
}