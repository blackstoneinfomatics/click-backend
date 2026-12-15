
import {
  Body,
  Controller,
  Delete,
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

import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

import type { JwtVerifyClaims } from '../../auth/jwt/interfaces/jwtclaims.interface';

import { CreateAddressDto } from '../dto/address/create-address.dto';
import { UpdateAddressDto } from '../dto/address/update-address.dto';
import { GetAddressesDto } from '../dto/address/get-addresses.dto';

import { UserAddressService } from '../services/user-address.service';

@ApiTags('User Addresses')
@Controller({
  path: 'users/addresses',
  version: '1',
})
export class UserAddressController {
  constructor(
    private readonly userAddressService: UserAddressService,
  ) {}

  // --------------------------------------------------
  // CREATE ADDRESS
  // --------------------------------------------------

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'USER_MANAGEMENT',
    entity: 'USER_ADDRESS',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Address created successfully.')
  async create(
    @Body() dto: CreateAddressDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.create(
      user.sub,
      dto,
    );
  }

  // --------------------------------------------------
  // GET ALL ADDRESSES
  // --------------------------------------------------

  @Get()
  @ResponseMessage('Addresses retrieved successfully.')
  async findAll(
    @Query() query: GetAddressesDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.findAll(
      user.sub,
      query,
    );
  }

  // --------------------------------------------------
  // GET ADDRESS BY ID
  // --------------------------------------------------

  @Get(':addressId')
  @ResponseMessage('Address retrieved successfully.')
  async findById(
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.findOne(
      user.sub,
      addressId,
    );
  }

  // --------------------------------------------------
  // UPDATE ADDRESS
  // --------------------------------------------------

  @Patch(':addressId')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'USER_MANAGEMENT',
    entity: 'USER_ADDRESS',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Address updated successfully.')
  async update(
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @Body() dto: UpdateAddressDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.update(
      user.sub,
      addressId,
      dto,
    );
  }

  // --------------------------------------------------
  // SET DEFAULT ADDRESS
  // --------------------------------------------------

  @Patch(':addressId/default')
  @Throttle({
    default: {
      limit: 10,
      ttl: 60000,
    },
  })
  @AuditLog({
    module: 'USER_MANAGEMENT',
    entity: 'USER_ADDRESS',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Default address updated successfully.')
  async setDefault(
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.setDefault(
      user.sub,
      addressId,
    );
  }

  // --------------------------------------------------
  // DELETE ADDRESS
  // --------------------------------------------------

  @Delete(':addressId')
  @HttpCode(HttpStatus.OK)
  @AuditLog({
    module: 'USER_MANAGEMENT',
    entity: 'USER_ADDRESS',
    action: AuditAction.DELETE,
  })
  @ResponseMessage('Address removed successfully.')
  async remove(
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.userAddressService.remove(
      user.sub,
      addressId,
    );
  }
}
