import { IsIn } from 'class-validator';

export class UpdateServiceAreaStatusDto {
  @IsIn(['ACTIVE', 'INACTIVE'])
  status!: 'ACTIVE' | 'INACTIVE';
}