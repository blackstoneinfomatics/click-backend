import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuthenticationService } from './authentication.service';
import { Public } from '../../../common/decorators/public.decorator';
import type { Request, Response } from 'express';
import { ResponseMessage } from 'src/common/decorators/response-message.decorator';
import { EmailPasswordLoginRequestDto } from './dto/email-password-login-request.dto';
import { EmailPasswordLoginServiceDto } from './dto/email-password-login.service.dto';
import { RefreshTokenRequestDto } from './dto/refresh-token-request.dto';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import type { JwtVerifyClaims } from '../jwt/interfaces/jwtclaims.interface';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Throttle } from '@nestjs/throttler';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { PasswordResetService } from './password-reset.service';
import { ConfirmForgotPasswordDto } from './dto/confirm-forgot-password.dto';
import { AuthRequestHeaders } from '../decorators/auth-request-headers.decorator';
import { AuthRequestHeadersDto } from './dto/auth-request-headers.dto';
import { SendOtpRequestDto } from './dto/send-otp-request.dto';
import { VerifyOtpRequestDto } from './dto/verify-otp-request.dto';

@ApiTags('Authentication')
@Controller({
  path: 'authentication',
  version: '1',
})
export class AuthenticationController {
  private readonly logger = new Logger(AuthenticationController.name);
  constructor(
    private readonly authService: AuthenticationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Public()
  @Post('email-password-login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Login successful.')
  async emailPasswordLogin(
    @Body() body: EmailPasswordLoginRequestDto,
    @Req() request: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const data: EmailPasswordLoginServiceDto = {
      ...body,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'] ?? undefined,
    };

    const tokens = await this.authService.emailPasswordLogin(data);

    const now = Math.floor(Date.now() / 1000);

    const isProduction = process.env.NODE_ENV === 'production';

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      maxAge: Math.max(0, tokens.accessExp - now) * 1000,
      path: '/',
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: Math.max(0, tokens.refreshExp - now) * 1000,
      path: '/',
    });

    return null;
  }

  @Public()
  @Post('send-otp')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('OTP sent successfully.')
  async sendOtp(
    @Body() dto: SendOtpRequestDto,
    @AuthRequestHeaders() headers: AuthRequestHeadersDto,
  ) {
    await this.authService.sendOtp(dto, headers);
    return null;
  }

  @Public()
  @Post('verify-otp')
   @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @HttpCode(HttpStatus.OK)
  async verifyOtp(
    @Body() dto: VerifyOtpRequestDto,
    @AuthRequestHeaders() headers: AuthRequestHeadersDto,
  ) {
    return this.authService.verifyOtp(dto, headers);
  }

  @Public()
  @Post('refresh-token')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Token refreshed successfully.')
  async refresh(
    @Body() body: RefreshTokenRequestDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    const tokens = await this.authService.refreshToken({
      refreshToken,
      authPlatform: body.authPlatform,
    });

    const now = Math.floor(Date.now() / 1000);

    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: Math.max(tokens.accessExp - now, 0) * 1000,
      path: '/',
    });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: Math.max(tokens.refreshExp - now, 0) * 1000,
      path: '/',
    });

    return null;
  }

  @Post('change-password')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password changed successfully. Please login again.')
  async changePassword(
    @CurrentUser() user: JwtVerifyClaims,
    @Body() body: ChangePasswordDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.changePassword(user.sub, body);

    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });

    return null;
  }

  @Public()
  @Post('forgot-password')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(
    'If an eligible account exists, password recovery instructions will be sent to the registered email.',
  )
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.passwordResetService.forgotPassword(body);

    return null;
  }

  @Public()
  @Post('forgot-password/confirm')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Password updated successfully. Please login again.')
  async confirmForgotPassword(@Body() body: ConfirmForgotPasswordDto) {
    await this.passwordResetService.confirmForgotPassword(body);

    return null;
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged out successfully.')
  async logout(
    @CurrentUser() user: JwtVerifyClaims,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sub, user.sessionId);

    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });

    return null;
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Logged out from all devices successfully.')
  async logoutAll(
    @CurrentUser() user: JwtVerifyClaims,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logoutAll(user.sub);

    res.clearCookie('accessToken', { path: '/' });
    res.clearCookie('refreshToken', { path: '/' });

    return null;
  }
}
