import { ROLES } from '@/common/constants/roles.constants';
import { AuditLog } from '@/common/decorators/audit-log.decorator';
import { CurrentUser } from '@/common/decorators/current-user.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import type { JwtVerifyClaims } from '@/modules/auth/jwt/interfaces/jwtclaims.interface';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuditAction } from '@prisma/client';
import { UpdateServiceAreaBoundaryDto } from '../dto/update-service-area-boundary.dto';
import { ServiceAreaBoundaryService } from '../services/service-area-boundary.service';
import { QueryBoundaryHistoryDto } from '../dto/query-boundary-history.dto';

@ApiTags('Service Area Boundary')
@Controller({
  path: 'service-areas',
  version: '1',
})
export class ServiceAreaBoundaryController {
  constructor(private readonly boundaryService: ServiceAreaBoundaryService) {}

  @Patch(':id/boundary')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  @AuditLog({
    module: 'SERVICE_AREA_MANAGEMENT',
    entity: 'SERVICE_AREA',
    action: AuditAction.UPDATE,
  })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area boundary updated successfully.')
  async updateBoundary(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServiceAreaBoundaryDto,
    @CurrentUser() user: JwtVerifyClaims,
  ) {
    return this.boundaryService.updateBoundary(id, dto, user.sub);
  }

  @Get(':id/boundary/history')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  //   @AuditLog({
  //     module: 'SERVICE_AREA_MANAGEMENT',
  //     entity: 'SERVICE_AREA',
  //     action: AuditAction.READ,
  //   })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area boundary history retrieved successfully.')
  async findBoundaryHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: QueryBoundaryHistoryDto,
  ) {
    return this.boundaryService.findBoundaryHistory(id, query);
  }

  @Get(':id/boundary/history/:version')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  // @AuditLog({
  //   module: 'SERVICE_AREA_MANAGEMENT',
  //   entity: 'SERVICE_AREA',
  //   action: AuditAction.READ,
  // })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Service area boundary version retrieved successfully.')
  async findBoundaryVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Param(
      'version',
      new ParseIntPipe({ errorHttpStatusCode: HttpStatus.BAD_REQUEST }),
    )
    version: number,
  ) {
    return this.boundaryService.findBoundaryVersion(id, version);
  }

  @Get(':id/boundary')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Roles(ROLES.SUPER_ADMIN)
  // @AuditLog({
  //   module: 'SERVICE_AREA_MANAGEMENT',
  //   entity: 'SERVICE_AREA',
  //   action: AuditAction.READ,
  // })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Current service area boundary retrieved successfully.')
  async findCurrentBoundary(@Param('id', ParseUUIDPipe) id: string) {
    return this.boundaryService.findCurrentBoundary(id);
  }
}
