import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@road-safety/contracts';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Allows a route to be called without a token. Every other route needs one. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Limits a route to the given roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
