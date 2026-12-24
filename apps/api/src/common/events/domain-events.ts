import type { Hazard, Incident, NearbyAlert, VehicleTelemetry } from '@road-safety/contracts';

/**
 * Events that modules use to react to each other without importing each other.
 * For example, incidents does not know that alerts and realtime are listening.
 */
export const DomainEvent = {
  TelemetryRecorded: 'telemetry.recorded',
  HazardRaised: 'hazard.raised',
  IncidentReported: 'incident.reported',
  IncidentStatusChanged: 'incident.status-changed',
  AlertRaised: 'alert.raised',
} as const;

export interface DomainEventPayloads {
  [DomainEvent.TelemetryRecorded]: VehicleTelemetry;
  [DomainEvent.HazardRaised]: Hazard;
  [DomainEvent.IncidentReported]: Incident;
  [DomainEvent.IncidentStatusChanged]: Incident;
  [DomainEvent.AlertRaised]: NearbyAlert;
}
