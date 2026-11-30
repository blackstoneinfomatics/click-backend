import { SetMetadata } from '@nestjs/common';
import { ROLES } from '@/common/constants/roles.constants';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: string[]) =>
  SetMetadata(ROLES_KEY, roles);