import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { Body, Controller, Get, HttpCode, HttpStatus, Patch } from '@nestjs/common';
import type { JwtVerifyClaims } from '../../auth/jwt/interfaces/jwtclaims.interface';
import { UsersService } from '@/modules/users/services/users.service';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ROLES } from '@/common/constants/roles.constants';
import { Roles } from '../../auth/decorators/roles.decorator';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { AuditAction } from '@prisma/client';

@ApiTags('User')
@Controller({
  path: 'user',
  version: '1',
})
export class UsersController {
  constructor(private readonly userService: UsersService) {}
  
  @Get('me')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @Roles(ROLES.DRIVER, ROLES.SUPER_ADMIN, ROLES.RIDER)
   @AuditLog({
    module: 'USER_MANAGEMENT',
    entity: 'USER',
    action: AuditAction.ACTIVATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('User information retrieved successfully.')
  async getCurrentUser(@CurrentUser() user: JwtVerifyClaims) {
    const currentUser = await this.userService.getCurrentUser(user);
    return currentUser;
  }

  @Patch('me')
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @Roles(ROLES.DRIVER, ROLES.SUPER_ADMIN, ROLES.RIDER)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('User information updated successfully.')
  async updateUser(@CurrentUser() user: JwtVerifyClaims,@Body() updateProfileDto: UpdateProfileDto) {
    const updateUser = await this.userService.updateProfile(user.sub, updateProfileDto);
    return updateUser;
  }
}
