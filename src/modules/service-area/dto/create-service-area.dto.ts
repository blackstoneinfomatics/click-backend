import {
  IsBoolean,
  IsNotEmpty,
  IsObject,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class CreateServiceAreaDto {

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  country!: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 3)
  countryCode!: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  state!: string;

  @IsString()
  @IsNotEmpty()
  @Length(1, 10)
  stateCode!: string;

  @IsString()
  @IsNotEmpty()
  @Length(2, 100)
  city!: string;

  @IsBoolean()
  is24x7!: boolean;

  @IsObject()
  boundary!: {
    type: 'MultiPolygon';
    coordinates: number[][][][] ;
  };
}