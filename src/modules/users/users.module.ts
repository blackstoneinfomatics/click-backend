import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { UserRepository } from './repositories/users.repository';

@Module({
  providers: [UsersService,UserRepository],
  controllers: [UsersController],
  exports: [UsersService,UserRepository],
})
export class UsersModule {}
