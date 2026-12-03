
import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, map } from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T>
  implements NestInterceptor<T, ApiResponse<unknown>>
{
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<unknown>> {
    const defaultMessage =
      this.reflector.getAllAndOverride<string>(
        'response_message',
        [context.getHandler(), context.getClass()],
      ) || 'Request successful';

    return next.handle().pipe(
      map((result): ApiResponse<unknown> => {
        const isObject =
          result !== null &&
          typeof result === 'object' &&
          !Array.isArray(result);

        const responseData = isObject
          ? (result as Record<string, unknown>)
          : undefined;

        const hasServiceMessage =
          responseData !== undefined &&
          typeof responseData['message'] === 'string' &&
          Object.prototype.hasOwnProperty.call(responseData, 'data');

        return {
          success: true,
          message: hasServiceMessage
            ? (responseData['message'] as string)
            : defaultMessage,
          data: hasServiceMessage
            ? responseData['data']
            : result,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
