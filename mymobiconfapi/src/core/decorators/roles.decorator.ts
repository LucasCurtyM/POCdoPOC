import { SetMetadata } from '@nestjs/common';
import { OrganizadorRolesEnum } from '../enum/cliente-organizador-roles.enum';

export const Roles = (...roles: OrganizadorRolesEnum[]) =>
  SetMetadata('roles', roles);
