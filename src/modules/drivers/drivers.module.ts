import { forwardRef, Module } from '@nestjs/common';
import { AdminDriverProfileController } from './controllers/admin/admin-driver-profile.controller';
import { DriverProfileRepository } from './repositories/driver-profile.repository';
import { DriverProfileService } from './services/driver-profile.service';
import { AuthenticationModule } from '../auth/authentication/authentication.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule,forwardRef(() => AuthenticationModule)],
  controllers: [AdminDriverProfileController],
  providers: [DriverProfileService, DriverProfileRepository],
  exports: [DriverProfileService, DriverProfileRepository],

})
export class DriversModule {}
