import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';

import { OtpService } from '../services/otp.service';
import { OtpChannel } from 'src/common/enums/otp-channel.enum';
import { OtpPurpose } from 'src/common/enums/otp-purpose.enum';
import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('OTP Test')
@Controller({
  path: 'otp/test',
  version: '1',
})
export class OtpTestController {
  constructor(private readonly otpService: OtpService) {}

  @Public()
  @Post('send')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('OTP sent successfully')
  async sendOtp(@Body('destination') destination: string) {
    return this.otpService.sendOtp({
      destination,
      channel: OtpChannel.SMS,
      purpose: OtpPurpose.AUTH_REGISTER,
    });
  }

  @Public()
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('OTP verified successfully')
  async verifyOtp(
    @Body('destination') destination: string,
    @Body('otp') otp: string,
  ) {
    return this.otpService.verifyOtp({
      destination,
      otp,
      channel: OtpChannel.SMS,
      purpose: OtpPurpose.AUTH_REGISTER,
    });
  }
}
