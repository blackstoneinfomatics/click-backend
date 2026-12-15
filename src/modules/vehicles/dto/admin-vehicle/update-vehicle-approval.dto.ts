import { IsIn } from 'class-validator';

export class UpdateVehicleApprovalDto {
  @IsIn(['APPROVED', 'REJECTED'])
  approvalStatus!: 'APPROVED' | 'REJECTED';
}