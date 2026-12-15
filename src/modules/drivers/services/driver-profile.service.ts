import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuthProviderType,
  DriverApprovalStatus,
  DriverEligibilityStatus,
  DriverOperationalStatus,
  DriverOnboardingStatus,
  Gender,
  Prisma,
  DriverOnboardingSource,
  DriverEmploymentType,
  DriverCategory,
} from '@prisma/client';

import { PrismaService } from '@/infrastructure/database/prisma.service';

import { UserRepository } from '../../users/repositories/users.repository';
import { AuthProviderRepository } from '../../auth/authentication/repositories/auth-provider.repository';

import { DriverProfileRepository } from '../repositories/driver-profile.repository';

import { CreateDriverProfileDto } from '../dto/driver-profile/create-driver-profile.dto';
import { GetDriverProfilesDto } from '../dto/driver-profile/get-driver-profiles.dto';
import { UpdateDriverProfileDto } from '../dto/driver-profile/update-driver-profile.dto';
import { createPaginatedResult } from '@/common/utils/pagination.util';
import { UserAddressRepository } from '@/modules/users/repositories/user-address.repository';

@Injectable()
export class DriverProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userRepository: UserRepository,
    private readonly authProviderRepository: AuthProviderRepository,
    private readonly driverProfileRepository: DriverProfileRepository,
    private readonly userAddressRepository : UserAddressRepository
  ) {}

  async create(dto: CreateDriverProfileDto, createdById: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // 1. Find active DRIVER role.
          const role = await this.userRepository.findRoleByCodeWithTransaction(
            tx,
            'DRIVER',
          );

          if (!role || !role.isActive || role.deletedAt) {
            throw new NotFoundException('Driver role not found');
          }

          // 2. Find existing user, including soft-deleted records.
          const existingUser =
            await this.userRepository.findByPhoneNumberIncludingDeletedWithTransaction(
              tx,
              dto.phoneNumber,
            );

          let user;

          if (existingUser) {
            if (existingUser.deletedAt || existingUser.status !== 'ACTIVE') {
              throw new BadRequestException(
                'This phone number belongs to an inactive or deleted account',
              );
            }

            user = existingUser;

            // 3. Prevent duplicate active DRIVER registration.
            const hasDriverRole = user.userRoles.some(
              (userRole) =>
                userRole.role.code === 'DRIVER' &&
                userRole.isActive &&
                !userRole.revokedAt,
            );

            if (hasDriverRole) {
              throw new ConflictException(
                'This user already has an active driver account with the phone number provided',
              );
            }

            // Assign or reactivate DRIVER role.
            await this.userRepository.assignRoleToExistingUserWithTransaction(
              tx,
              user.id,
              role.id,
            );
          } else {
            // 4. Create new User.
            user = await this.userRepository.createUserWithTransaction(tx, {
              phoneNumber: dto.phoneNumber,
              firstName: dto.firstName,
              lastName: dto.lastName,
              email: dto.email,
              gender: dto.gender,
              dateOfBirth: dto.dateOfBirth
                ? new Date(dto.dateOfBirth)
                : undefined,
            });

            // Assign DRIVER role.
            await this.userRepository.assignRoleToExistingUserWithTransaction(
              tx,
              user.id,
              role.id,
            );
          }

          // 5. Create or reuse PHONE_OTP provider.
          await this.authProviderRepository.createPhoneOtpProviderWithTransaction(
            tx,
            user.id,
            dto.phoneNumber,
          );

          // 6. Prevent duplicate DriverProfile.
          const existingProfile =
            await this.driverProfileRepository.findByUserIdWithTransaction(
              tx,
              user.id,
            );

          if (existingProfile) {
            throw new ConflictException(
              'A driver profile already exists for this user',
            );
          }

          await this.userAddressRepository.createWithTransaction(tx, user.id, {
            ...dto.address,
            country: dto.address.country.toUpperCase(),
            isDefault: dto.address.isDefault ?? true,
            isActive: true,
          });

          return this.driverProfileRepository.create(tx, {
            user: {
              connect: { id: user.id },
            },
            driverCategory: dto.driverCategory,
            employmentType: dto.employmentType,
            onboardingSource: DriverOnboardingSource.ADMIN,
          });
        },
        {
          maxWait: 10000,
          timeout: 20000,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'A user, authentication provider or driver profile already exists',
        );
      }

      throw error;
    }
  }

  async findAll(query: GetDriverProfilesDto) {
    const { items, totalItems, page, limit } =
      await this.driverProfileRepository.findAll(query);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async findById(id: string) {
    const driver = await this.driverProfileRepository.findById(id);

    if (!driver) {
      throw new NotFoundException('Driver profile not found');
    }

    return driver;
  }

  async updateProfile(id: string, dto: UpdateDriverProfileDto) {
    return this.prisma.$transaction(async (tx) => {
      const driver = await this.driverProfileRepository.findByIdWithTransaction(
        tx,
        id,
      );

      if (!driver) {
        throw new NotFoundException('Driver profile not found');
      }

      if (Object.values(dto).every((value) => value === undefined)) {
        throw new BadRequestException(
          'At least one field is required to update driver profile',
        );
      }

      const userData: Prisma.UserUpdateInput = {
        ...(dto.firstName !== undefined && {
          firstName: dto.firstName,
        }),
        ...(dto.lastName !== undefined && {
          lastName: dto.lastName,
        }),
        ...(dto.gender !== undefined && {
          gender: dto.gender,
        }),
        ...(dto.dateOfBirth !== undefined && {
          dateOfBirth: new Date(dto.dateOfBirth),
        }),
      };

      const driverData: Prisma.DriverProfileUpdateInput = {
        ...(dto.driverCategory !== undefined && {
          driverCategory: dto.driverCategory,
        }),
        ...(dto.employmentType !== undefined && {
          employmentType: dto.employmentType,
        }),
      };

      return this.driverProfileRepository.updateProfile(
        tx,
        id,
        userData,
        driverData,
      );
    });
  }

  async updateApproval(
    id: string,
    approvalStatus: DriverApprovalStatus,
    approvedById: string,
  ) {
    const driver = await this.findById(id);

    if (
      approvalStatus !== DriverApprovalStatus.APPROVED &&
      approvalStatus !== DriverApprovalStatus.REJECTED
    ) {
      throw new BadRequestException('Invalid approval status');
    }

    if (driver.approvalStatus === approvalStatus) {
      throw new BadRequestException(
        `Driver is already ${approvalStatus.toLowerCase()}`,
      );
    }

    return this.driverProfileRepository.updateApproval(
      id,
      approvalStatus,
      approvalStatus === DriverApprovalStatus.APPROVED ? new Date() : null,
      approvalStatus === DriverApprovalStatus.APPROVED ? approvedById : null,
    );
  }

  async updateOperationalStatus(
    id: string,
    operationalStatus: DriverOperationalStatus,
  ) {
    const driver = await this.findById(id);

    if (
      operationalStatus === DriverOperationalStatus.ACTIVE &&
      driver.approvalStatus !== DriverApprovalStatus.APPROVED
    ) {
      throw new BadRequestException('Only approved drivers can be activated');
    }

    return this.driverProfileRepository.updateOperationalStatus(
      id,
      operationalStatus,
    );
  }

  async updateEligibility(
    id: string,
    eligibilityStatus: DriverEligibilityStatus,
  ) {
    const driver = await this.findById(id);

    if (
      eligibilityStatus === DriverEligibilityStatus.ELIGIBLE &&
      (driver.approvalStatus !== DriverApprovalStatus.APPROVED ||
        driver.operationalStatus !== DriverOperationalStatus.ACTIVE ||
        driver.onboardingStatus !== DriverOnboardingStatus.COMPLETED)
    ) {
      throw new BadRequestException(
        'Driver must be approved, active and have completed onboarding',
      );
    }

    return this.driverProfileRepository.updateEligibility(
      id,
      eligibilityStatus,
    );
  }

  async updateOnboardingStatus(
    id: string,
    onboardingStatus: DriverOnboardingStatus,
  ) {
    await this.findById(id);

    const onboardingCompletedAt =
      onboardingStatus === DriverOnboardingStatus.COMPLETED ? new Date() : null;

    return this.driverProfileRepository.updateOnboardingStatus(
      id,
      onboardingStatus,
      onboardingCompletedAt,
    );
  }

  async softDelete(id: string) {
    const driver = await this.findById(id);

    if (driver.operationalStatus === DriverOperationalStatus.ACTIVE) {
      throw new BadRequestException('Active drivers cannot be deleted');
    }

    return this.driverProfileRepository.softDelete(id);
  }

  async createForSelfRegistration(
    userId: string,
    employmentType: DriverEmploymentType,
  ) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // 1. Check existing driver profile.
          const existingProfile =
            await this.driverProfileRepository.findByUserIdWithTransaction(
              tx,
              userId,
            );

          if (existingProfile) {
            throw new ConflictException('Driver profile already exists');
          }

          // 2. Create subscription driver profile.
          return this.driverProfileRepository.create(tx, {
            user: {
              connect: {
                id: userId,
              },
            },
            driverCategory: DriverCategory.SUBSCRIPTION_DRIVER,
            employmentType,
            onboardingSource: DriverOnboardingSource.SELF_REGISTERED,
          });
        },
        {
          maxWait: 10000,
          timeout: 20000,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Driver profile already exists');
      }

      throw error;
    }
  }
}
