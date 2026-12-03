import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';

import { AuthRequestHeadersDto } from '../authentication/dto/auth-request-headers.dto';
import { AuthPlatform } from '../enum/authPlatform.enum';
import { DevicePlatform } from '../enum/devicePlatform.enum';

export const AuthRequestHeaders = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthRequestHeadersDto => {
    const request = ctx.switchToHttp().getRequest();

    const headers = {
      authPlatform: request.headers['x-auth-platform'],
      devicePlatform: request.headers['x-device-platform'],
      deviceId: request.headers['x-device-id'],
      appVersion: request.headers['x-app-version'],
    };

    if (
      !Object.values(AuthPlatform).includes(headers.authPlatform) ||
      !Object.values(DevicePlatform).includes(headers.devicePlatform) ||
      typeof headers.deviceId !== 'string' ||
      !headers.deviceId.trim()
    ) {
      throw new BadRequestException('Invalid authentication headers.');
    }

    if (
      headers.authPlatform === AuthPlatform.RIDER_APP ||
      headers.authPlatform === AuthPlatform.DRIVER_APP
    ) {
      if (
        ![
          DevicePlatform.ANDROID,
          DevicePlatform.IOS,
        ].includes(headers.devicePlatform)
      ) {
        throw new BadRequestException(
          'Invalid device platform for mobile application.',
        );
      }
    } else {
      throw new BadRequestException(
        'This authentication platform is not allowed.',
      );
    }

    return {
      authPlatform: headers.authPlatform,
      devicePlatform: headers.devicePlatform,
      deviceId: headers.deviceId.trim(),
      appVersion: headers.appVersion,
    };
  },
);