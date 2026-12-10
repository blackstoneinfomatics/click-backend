import { PartialType, OmitType } from '@nestjs/swagger';

import { CreateVehicleDocumentTypeDto } from './create-vehicle-document-type.dto';

export class UpdateVehicleDocumentTypeDto extends PartialType(
  OmitType(CreateVehicleDocumentTypeDto, ['code'] as const),
) {}