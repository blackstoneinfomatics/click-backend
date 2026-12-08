import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Patch,
  Query,
  Delete,
} from '@nestjs/common';
import { ServiceAreaService } from '../services/service-area.service';
import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Throttle } from '@nestjs/throttler';
import { AuditAction } from '@prisma/client';
import { Roles } from '../../auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '../../auth/jwt/interfaces/jwtclaims.interface';
import { CreateServiceAreaDto } from '../dto/create-service-area.dto';
import { QueryServiceAreaDto } from '../dto/query-service-area.dto';
import { ApiTags } from '@nestjs/swagger';
import { UpdateServiceAreaDto } from '../dto/update-service-area.dto';
import { UpdateServiceAreaStatusDto } from '../dto/update-service-area-status.dto';

@ApiTags('Service Area')
@Controller({
  path: 'service-areas',
  version: '1',
})
export class ServiceAreaController {
  constructor(private readonly serviceAreaService: ServiceAreaService) {}

  @Post()
  @Throttle({
    default: {
      limit: 5,
      ttl: 60000,
    },
  })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.CREATE,
  })
  @HttpCode(HttpStatus.CREATED)
  @ResponseMessage('Service area created successfully.')
  async create(
    @Body() dto: CreateServiceAreaDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.serviceAreaService.create(dto, user.sub);
  }

  @Get()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service areas retrieved successfully.')
  async findAll(@Query() query: QueryServiceAreaDto) {
    return this.serviceAreaService.findAll(query);
  }

  @Get(':id')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  //   @AuditLog({
  //     module: 'SERVICE_AREA_MANAGEMENT',
  //     entity: 'SERVICE_AREA',
  //     action: AuditAction.READ,
  //   })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area retrieved successfully.')
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return this.serviceAreaService.findById(id);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area updated successfully.')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceAreaDto,
  ) {
    return this.serviceAreaService.update(id, dto);
  }

  @Patch(':id/status/:status')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area status updated successfully.')
  async updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('status') status: 'ACTIVE' | 'INACTIVE',
  ) {
    return this.serviceAreaService.updateStatus(id, status);
  }

  @Delete(':id')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.DELETE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area archived successfully.')
  async archive(@Param('id', ParseUUIDPipe) id: string) {
    return this.serviceAreaService.archive(id);
  }
}
