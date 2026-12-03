import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

import { AuthPlatform } from '../../enum/authPlatform.enum';
import { DevicePlatform } from '../../enum/devicePlatform.enum';

export class AuthRequestHeadersDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEnum(AuthPlatform, {
    message: 'Invalid application platform.',
  })
  authPlatform!: AuthPlatform;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEnum(DevicePlatform, {
    message: 'Invalid device platform.',
  })
  devicePlatform!: DevicePlatform;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  deviceId!: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(20)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'Invalid app version format.',
  })
  appVersion?: string;

  // Country code (ISO 3166-1 alpha-2)
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @Matches(/^[A-Z]{2}$/, {
    message: 'Invalid country code. Use ISO 3166-1 alpha-2 format.',
  })
  countryCode?: string;
}