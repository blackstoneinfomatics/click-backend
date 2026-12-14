
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuditAction } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';

import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

import { Roles } from '../../../auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '../../../auth/jwt/interfaces/jwtclaims.interface';

import { CreateDriverProfileDto } from '../../dto/driver-profile/create-driver-profile.dto';
import { GetDriverProfilesDto } from '../../dto/driver-profile/get-driver-profiles.dto';
import { UpdateDriverProfileDto } from '../../dto/driver-profile/update-driver-profile.dto';
import { UpdateDriverApprovalDto } from '../../dto/driver-profile/update-driver-approval.dto';
import { UpdateDriverOperationalStatusDto } from '../../dto/driver-profile/update-driver-operational-status.dto';
import { UpdateDriverEligibilityDto } from '../../dto/driver-profile/update-driver-eligibility.dto';
import { DriverProfileService } from '../../services/driver-profile.service';

@ApiTags('Admin Driver Profiles')
@Controller({
  path: 'admin/drivers',
  version: '1',
})
@Roles(ROLES.SUPER_ADMIN)
export class AdminDriverProfileController {
  constructor(
    private readonly driverProfileService: DriverProfileService,
  ) {}

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'DRIVER_MANAGEMENT',
    entity: 'DRIVER_PROFILE',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Driver created successfully.')
  async create(
    @Body() dto: CreateDriverProfileDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.driverProfileService.create(dto, user.sub);
  }

  @Get()
  @ResponseMessage('Drivers retrieved successfully.')
  async findAll(@Query() query: GetDriverProfilesDto) {
    return this.driverProfileService.findAll(query);
  }

  @Get(':id')
  @ResponseMessage('Driver retrieved successfully.')
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.driverProfileService.findById(id);
  }

 @Patch(':id/profile')
@Throttle({
  default: {
    limit: 10,
    ttl: 60000,
  },
})
@AuditLog({
  module: 'DRIVER_MANAGEMENT',
  entity: 'DRIVER_PROFILE',
  action: AuditAction.UPDATE,
})
@HttpCode(HttpStatus.OK)
@ResponseMessage('Driver profile updated successfully.')
async updateProfile(
  @Param('id', ParseUUIDPipe) id: string,
  @Body() dto: UpdateDriverProfileDto,
) {
  return this.driverProfileService.updateProfile(
    id,
    dto,
  );
}

  @Patch(':id/approval')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'DRIVER_MANAGEMENT',
    entity: 'DRIVER_PROFILE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Driver approval status updated successfully.')
  async updateApproval(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverApprovalDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.driverProfileService.updateApproval(
      id,
      dto.approvalStatus,
      user.sub,
    );
  }

  @Patch(':id/operational-status')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'DRIVER_MANAGEMENT',
    entity: 'DRIVER_PROFILE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Driver operational status updated successfully.')
  async updateOperationalStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverOperationalStatusDto,
  ) {
    return this.driverProfileService.updateOperationalStatus(
      id,
      dto.operationalStatus,
    );
  }

  @Patch(':id/eligibility')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'DRIVER_MANAGEMENT',
    entity: 'DRIVER_PROFILE',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Driver eligibility status updated successfully.')
  async updateEligibility(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateDriverEligibilityDto,
  ) {
    return this.driverProfileService.updateEligibility(
      id,
      dto.eligibilityStatus,
    );
  }
}
