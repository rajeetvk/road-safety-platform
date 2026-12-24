import type { NearbyAlert } from './alert.js';
import type { Hazard } from './hazard.js';
import type { Incident } from './incident.js';
import type { VehicleTelemetry } from './telemetry.js';

/** WebSocket events pushed by the backend to the dashboard and mobile app. */
export interface ServerToClientEvents {
  'telemetry:updated': (telemetry: VehicleTelemetry) => void;
  'hazard:raised': (hazard: Hazard) => void;
  'incident:changed': (incident: Incident) => void;
  'alert:raised': (alert: NearbyAlert) => void;
}
