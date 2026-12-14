import { forwardRef, Module } from '@nestjs/common';
import { AuthenticationService } from './authentication.service';
import { AuthenticationController } from './authentication.controller';
import { AuthProviderRepository } from './repositories/auth-provider.repository';
import { JwtModule } from '../jwt/jwt.module';
import { SessionModule } from '../session/session.module';
import { PasswordResetRepository } from './repositories/password-reset.repository';
import { PasswordResetService } from './password-reset.service';
import { OtpModule } from '@/modules/otp/otp.module';
import { UsersModule } from '@/modules/users/users.module';
import { DriversModule } from '@/modules/drivers/drivers.module';

@Module({
  imports: [JwtModule,SessionModule, OtpModule, UsersModule,forwardRef(() => DriversModule)],
  providers: [AuthenticationService,AuthProviderRepository,PasswordResetRepository, PasswordResetService],
  controllers: [AuthenticationController],
  exports: [AuthenticationService,AuthProviderRepository],
})
export class AuthenticationModule {}
