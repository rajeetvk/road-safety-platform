import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { requestFrom } from './request-user.js';

/** Lets drivers report only for the vehicle they are assigned to. */
@Injectable()
export class OwnVehicleGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const { user, params } = requestFrom(context);
    return Boolean(user?.vehicleId) && user?.vehicleId === params.vehicleId;
  }
}
