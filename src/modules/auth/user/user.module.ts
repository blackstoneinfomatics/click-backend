import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserRepository } from './repositories/users.repository';

@Module({
  providers: [UserService,UserRepository],
  controllers: [UserController]
})
export class UserModule {}
