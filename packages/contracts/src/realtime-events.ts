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
  /** Sent to a driver on every connection, so an alert is not missed while offline. */
  'alerts:current': (alerts: NearbyAlert[]) => void;
  /** Tells drivers to remove the alerts about this incident. */
  'incident:resolved': (incidentId: string) => void;
}
