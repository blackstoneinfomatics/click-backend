import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { RiderServiceAreaService } from '../services/rider-service-area.service';
import { CheckRideAvailabilityDto } from '../dto/rider/check-ride-availability.dto';
import { Roles } from '@/modules/auth/decorators/roles.decorator';
import { ROLES } from '@/common/constants/roles.constants';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';

@Controller({
  path: 'rider/service-areas',
  version: '1',
})
@Roles(ROLES.RIDER, ROLES.SUPER_ADMIN)
export class RiderServiceAreaController {
  constructor(
    private readonly riderServiceAreaService: RiderServiceAreaService,
  ) {}

  @Post('check-ride-availability')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Ride availability checked successfully.')
  checkRideAvailability(
    @Body() dto: CheckRideAvailabilityDto,
  ) {
    return this.riderServiceAreaService.checkRideAvailability(dto);
  }
}