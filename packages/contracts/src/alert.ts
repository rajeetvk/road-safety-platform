import type { Incident } from './incident.js';

/** Vehicles within this distance of an accident or fire are alerted. */
export const ALERT_RADIUS_M = 1000;

export interface NearbyAlert {
  /** The vehicle being warned, not the one that had the incident. */
  vehicleId: string;
  distanceM: number;
  incident: Incident;
}
