import {
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  Matches,
} from 'class-validator';

export class UploadFileDto {
  @IsString()
  @IsNotEmpty()
  @IsIn([
    'users/drivers',
    'users/riders',
    'vehicles/driver-vehicles',
    'vehicles/vehicle-documents',
     'vehicles/vehicle-types',
    'documents/identity',
    'documents/licenses',
    'documents/insurance',
    'branding/logos',
    'branding/banners',
    'general',
  ])
  folder!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[a-zA-Z0-9_-]+$/)
  entityFolder!: string;
}