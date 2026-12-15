import { PartialType } from '@nestjs/swagger';
import { VehicleRegistrationFieldsDto } from './vehicle-registration-fields.dto';

export class UpdateVehicleFieldsDto extends PartialType(
  VehicleRegistrationFieldsDto,
) {}