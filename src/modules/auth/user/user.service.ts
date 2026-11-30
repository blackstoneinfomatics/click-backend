import { ForbiddenException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { JwtVerifyClaims } from '../jwt/interfaces/jwtclaims.interface';
import { UserRepository } from './repositories/users.repository';
import { CurrentUserResponse } from './interfaces/current-user-response.interface';

@Injectable()
export class UserService {
    private readonly logger = new Logger(UserService.name);
   constructor(
      private readonly userRepository: UserRepository,
   ) {}
   
    async getCurrentUser(
  claims: JwtVerifyClaims,
): Promise<CurrentUserResponse> {
  try {
    const userRole = await this.userRepository.findActiveUserRole(
      claims.sub,
      claims.roleId,
      claims.role,
    );

    if (!userRole) {
      throw new ForbiddenException(
        'Your account or role is inactive or no longer assigned.',
      );
    }

    const user = userRole.user;

    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      displayName: user.displayName,
      email: user.email,
      phoneNumber: user.phoneNumber,
      dateOfBirth: user.dateOfBirth ? user.dateOfBirth.toISOString() : null,
      avatarUrl: user.avatarUrl,
      status: user.status,
      role: {
        id: userRole.role.id,
        name: userRole.role.name,
      },
    };
  } catch (error) {
    if (error instanceof ForbiddenException) throw error;

    throw new InternalServerErrorException(
      'Unable to retrieve current user.',
    );
  }
}
}
