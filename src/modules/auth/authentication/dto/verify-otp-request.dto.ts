import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

export class VerifyOtpRequestDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+[1-9]\d{7,14}$/, {
    message: 'Invalid phone number format.',
  })
  phoneNumber!: string;

  @IsString()
  @Matches(/^\d{4,8}$/, {
    message: 'OTP must contain 4 to 8 digits.',
  })
  otp!: string;
}