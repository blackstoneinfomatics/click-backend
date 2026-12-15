import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { JwtVerifyClaims } from '../../auth/jwt/interfaces/jwtclaims.interface';
import { UserRepository } from '../repositories/users.repository';
import { CurrentUserResponse } from '../interfaces/current-user-response.interface';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { Gender } from '@prisma/client';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);
  constructor(private readonly userRepository: UserRepository) {}

  async getCurrentUser(claims: JwtVerifyClaims): Promise<CurrentUserResponse> {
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
        userCode: user.userCode,
        firstName: user.firstName,
        lastName: user.lastName,
        gender: user.gender,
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

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('At least one profile field is required');
    }

    return this.userRepository.updateProfile(userId, dto);
  }

  async findByPhoneNumber(phoneNumber: string) {
    return this.userRepository.findByPhoneNumber(phoneNumber);
  }

  async findRoleByCode(roleCode: string) {
    return this.userRepository.findRoleByCode(roleCode);
  }

  async createUserWithRole(data: {
  phoneNumber: string;
  firstName: string;
  lastName?: string;
  email?: string;
  gender?: Gender;
  dateOfBirth?: Date;
  roleId: string;
}) {
  return this.userRepository.createUserWithRole(data);
}

async assignRoleToExistingUser(userId: string, roleId: string) {
  return this.userRepository.assignRoleToExistingUser(userId, roleId);
}
}
