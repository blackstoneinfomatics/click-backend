import { Module } from '@nestjs/common';
import { UsersService } from './services/users.service';
import { UsersController } from './controllers/users.controller';
import { UserRepository } from './repositories/users.repository';
import { UserAddressService } from './services/user-address.service';
import { UserAddressRepository } from './repositories/user-address.repository';
import { UserAddressController } from './controllers/user-address.controller';

@Module({
  providers: [UsersService,UserRepository,UserAddressService,UserAddressRepository],
  controllers: [UsersController,UserAddressController],
  exports: [UsersService,UserRepository,UserAddressService,UserAddressRepository],
})
export class UsersModule {}
