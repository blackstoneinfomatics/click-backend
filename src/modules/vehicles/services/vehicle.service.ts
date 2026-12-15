import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  Prisma,
  VehicleApprovalStatus,
  VehicleOwnerType,
  VehicleStatus,
} from '@prisma/client';

import { VehicleRepository } from '../repositories/vehicle.repository';

import { CreateAdminVehicleDto } from '../dto/admin-vehicle/create-admin-vehicle.dto';
import { UpdateAdminVehicleDto } from '../dto/admin-vehicle/update-admin-vehicle.dto';
import { GetAdminVehiclesDto } from '../dto/admin-vehicle/get-admin-vehicles.dto';
import { UpdateVehicleApprovalDto } from '../dto/admin-vehicle/update-vehicle-approval.dto';
import { UpdateAdminVehicleStatusDto } from '../dto/admin-vehicle/update-admin-vehicle-status.dto';

import { CreateDriverVehicleDto } from '../dto/driver-vehicle/create-driver-vehicle.dto';
import { UpdateDriverVehicleDto } from '../dto/driver-vehicle/update-driver-vehicle.dto';
import { GetDriverVehiclesDto } from '../dto/driver-vehicle/get-driver-vehicles.dto';

@Injectable()
export class VehicleService {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  // --------------------------------------------------
  // COMMON - NORMALIZE REGISTRATION NUMBER
  // --------------------------------------------------

  private normalizeRegistrationNumber(registrationNumber: string) {
    return registrationNumber.trim().toUpperCase();
  }

  // --------------------------------------------------
  // COMMON - CHECK REGISTRATION NUMBER
  // --------------------------------------------------

  private async validateRegistrationNumber(
    registrationNumber: string,
    excludeVehicleId?: string,
  ) {
    const normalizedNumber =
      this.normalizeRegistrationNumber(registrationNumber);

    const existingVehicle =
      await this.vehicleRepository.findByRegistrationNumber(normalizedNumber);

    if (existingVehicle && existingVehicle.id !== excludeVehicleId) {
      throw new ConflictException('Vehicle registration number already exists');
    }

    return normalizedNumber;
  }

  // --------------------------------------------------
  // COMMON - VALIDATE VEHICLE MODEL
  // --------------------------------------------------

  private async validateVehicleModel(vehicleModelId: string) {
    const vehicleModel =
      await this.vehicleRepository.findActiveVehicleModel(vehicleModelId);

    if (!vehicleModel) {
      throw new BadRequestException('Vehicle model is invalid or inactive');
    }

    return vehicleModel;
  }

  // --------------------------------------------------
  // COMMON - HANDLE DATABASE UNIQUE CONSTRAINT
  // --------------------------------------------------

  private handleDatabaseError(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Vehicle registration number already exists');
    }

    throw error;
  }

  // ==================================================
  // ADMIN VEHICLE OPERATIONS
  // ==================================================

  // --------------------------------------------------
  // ADMIN - REGISTER COMPANY VEHICLE
  // --------------------------------------------------

  async createAdminVehicle(dto: CreateAdminVehicleDto, adminId: string) {
    await this.validateVehicleModel(dto.vehicleModelId);

    const registrationNumber = await this.validateRegistrationNumber(
      dto.registrationNumber,
    );

    try {
      return await this.vehicleRepository.create({
        vehicleModelId: dto.vehicleModelId,
        registrationNumber,
        manufacturingYear: dto.manufacturingYear,
        color: dto.color,

        ownerType: VehicleOwnerType.COMPANY,
        ownerUserId: null,

        approvalStatus: VehicleApprovalStatus.NOT_REQUIRED,
        status: VehicleStatus.ACTIVE,

        createdById: adminId,
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // --------------------------------------------------
  // ADMIN - GET ALL VEHICLES
  // --------------------------------------------------

  async findAllAdminVehicles(query: GetAdminVehiclesDto) {
    return this.vehicleRepository.findAllAdmin(query);
  }

  // --------------------------------------------------
  // ADMIN - GET VEHICLE BY ID
  // --------------------------------------------------

  async findAdminVehicleById(vehicleId: string) {
    const vehicle = await this.vehicleRepository.findById(vehicleId);

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  // --------------------------------------------------
  // ADMIN - UPDATE VEHICLE
  // --------------------------------------------------

  async updateAdminVehicle(
    vehicleId: string,
    dto: UpdateAdminVehicleDto,
    adminId: string,
  ) {
    await this.findAdminVehicleById(vehicleId);

    if (dto.vehicleModelId) {
      await this.validateVehicleModel(dto.vehicleModelId);
    }

    let registrationNumber: string | undefined;

    if (dto.registrationNumber) {
      registrationNumber = await this.validateRegistrationNumber(
        dto.registrationNumber,
        vehicleId,
      );
    }

    try {
      return await this.vehicleRepository.update(vehicleId, {
        ...dto,
        ...(registrationNumber && { registrationNumber }),
        updatedById: adminId,
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // --------------------------------------------------
  // ADMIN - APPROVE / REJECT DRIVER VEHICLE
  // --------------------------------------------------

  async updateVehicleApproval(
    vehicleId: string,
    dto: UpdateVehicleApprovalDto,
    adminId: string,
  ) {
    const vehicle = await this.findAdminVehicleById(vehicleId);

    if (vehicle.ownerType !== VehicleOwnerType.DRIVER) {
      throw new BadRequestException(
        'Only driver-owned vehicles require approval',
      );
    }

    if (vehicle.approvalStatus !== VehicleApprovalStatus.PENDING) {
      throw new BadRequestException(
        'Only pending vehicles can be approved or rejected',
      );
    }

    return this.vehicleRepository.updateApproval(
      vehicleId,
      dto.approvalStatus,
      adminId,
    );
  }

  // --------------------------------------------------
  // ADMIN - UPDATE VEHICLE STATUS
  // --------------------------------------------------

  async updateAdminVehicleStatus(
    vehicleId: string,
    dto: UpdateAdminVehicleStatusDto,
    adminId: string,
  ) {
    await this.findAdminVehicleById(vehicleId);

    return this.vehicleRepository.updateStatus(vehicleId, dto.status, adminId);
  }

  // ==================================================
  // DRIVER VEHICLE OPERATIONS
  // ==================================================

  // --------------------------------------------------
  // DRIVER - REGISTER OWN VEHICLE
  // --------------------------------------------------

  async createDriverVehicle(dto: CreateDriverVehicleDto, driverUserId: string) {
    const driverProfile =
      await this.vehicleRepository.findEligibleDriverProfile(driverUserId);

    if (!driverProfile) {
      throw new BadRequestException(
        'Only eligible subscription drivers can register vehicles',
      );
    }

    await this.validateVehicleModel(dto.vehicleModelId);

    const registrationNumber = await this.validateRegistrationNumber(
      dto.registrationNumber,
    );

    try {
      return await this.vehicleRepository.create({
        vehicleModelId: dto.vehicleModelId,
        registrationNumber,
        manufacturingYear: dto.manufacturingYear,
        color: dto.color,

        ownerType: VehicleOwnerType.DRIVER,
        ownerUserId: driverUserId,

        approvalStatus: VehicleApprovalStatus.PENDING,
        status: VehicleStatus.ACTIVE,

        createdById: driverUserId,
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // --------------------------------------------------
  // DRIVER - GET OWN VEHICLES
  // --------------------------------------------------

  async findAllDriverVehicles(
    driverUserId: string,
    query: GetDriverVehiclesDto,
  ) {
    return this.vehicleRepository.findAllDriver(driverUserId, query);
  }

  // --------------------------------------------------
  // DRIVER - GET OWN VEHICLE BY ID
  // --------------------------------------------------

  async findDriverVehicleById(vehicleId: string, driverUserId: string) {
    const vehicle = await this.vehicleRepository.findByIdForOwner(
      vehicleId,
      driverUserId,
    );

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  // --------------------------------------------------
  // DRIVER - UPDATE OWN VEHICLE
  // --------------------------------------------------

  async updateDriverVehicle(
    vehicleId: string,
    dto: UpdateDriverVehicleDto,
    driverUserId: string,
  ) {
    const vehicle = await this.findDriverVehicleById(vehicleId, driverUserId);

    if (vehicle.approvalStatus === VehicleApprovalStatus.APPROVED) {
      throw new BadRequestException(
        'Approved vehicle details cannot be changed. Contact Admin.',
      );
    }

    if (dto.vehicleModelId) {
      await this.validateVehicleModel(dto.vehicleModelId);
    }

    let registrationNumber: string | undefined;

    if (dto.registrationNumber) {
      registrationNumber = await this.validateRegistrationNumber(
        dto.registrationNumber,
        vehicleId,
      );
    }

    try {
      return await this.vehicleRepository.update(vehicleId, {
        ...dto,
        ...(registrationNumber && { registrationNumber }),
        updatedById: driverUserId,
      });
    } catch (error) {
      this.handleDatabaseError(error);
    }
  }

  // ==========================================
  // ADMIN - REMOVE VEHICLE
  // ==========================================

  async removeAdminVehicle(vehicleId: string, adminId: string) {
    // Check vehicle exists and is not deleted
    const vehicle = await this.vehicleRepository.findById(vehicleId);

    if (!vehicle || vehicle.deletedAt) {
      throw new NotFoundException('Vehicle not found');
    }

    // Soft delete vehicle
    const result = await this.vehicleRepository.softDelete(vehicleId, adminId);

    if (result.count === 0) {
      throw new NotFoundException('Vehicle not found');
    }

    return {
      message: 'Vehicle removed successfully',
    };
  }

  // ==========================================
  // DRIVER - REMOVE OWN VEHICLE
  // ==========================================

  async removeDriverVehicle(vehicleId: string, driverUserId: string) {
    // Verify vehicle belongs to logged-in driver
    const vehicle = await this.vehicleRepository.findByIdForOwner(
      vehicleId,
      driverUserId,
    );

    if (!vehicle || vehicle.deletedAt) {
      throw new NotFoundException('Vehicle not found');
    }

    // Soft delete vehicle
    const result = await this.vehicleRepository.softDelete(
      vehicleId,
      driverUserId,
    );

    if (result.count === 0) {
      throw new NotFoundException('Vehicle not found');
    }

    return {
      message: 'Vehicle removed successfully',
    };
  }
}
