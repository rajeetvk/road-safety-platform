import type { Hazard, Incident, NearbyAlert, VehicleTelemetry } from '@road-safety/contracts';
import type { FleetSnapshot, SentAlert, Vehicle } from '@/lib/api-client';

const MAX_HAZARDS = 20;

/** Matches how long the backend treats a silent vehicle as online. */
export const ONLINE_WINDOW_MS = 30_000;

export interface FleetVehicle extends Vehicle {
  /** When this browser last heard from the vehicle. */
  lastHeardMs: number | null;
}

export interface FleetState {
  vehicles: FleetVehicle[];
  /** Open incidents, newest first. */
  incidents: Incident[];
  /** Latest collision warnings, newest first. */
  hazards: Hazard[];
  sentAlerts: SentAlert[];
}

export type FleetAction =
  | { type: 'snapshotLoaded'; snapshot: FleetSnapshot; nowMs: number }
  | { type: 'telemetryReceived'; telemetry: VehicleTelemetry; nowMs: number }
  | { type: 'hazardRaised'; hazard: Hazard }
  | { type: 'incidentChanged'; incident: Incident }
  | { type: 'alertRaised'; alert: NearbyAlert };

export const EMPTY_FLEET: FleetState = {
  vehicles: [],
  incidents: [],
  hazards: [],
  sentAlerts: [],
};

export const isOnline = (vehicle: FleetVehicle, nowMs: number) =>
  vehicle.lastHeardMs !== null && nowMs - vehicle.lastHeardMs < ONLINE_WINDOW_MS;

export function fleetReducer(state: FleetState, action: FleetAction): FleetState {
  switch (action.type) {
    case 'snapshotLoaded': {
      const { vehicles, openIncidents, recentHazards, sentAlerts } = action.snapshot;
      return {
        vehicles: vehicles.map((vehicle) => ({
          ...vehicle,
          lastHeardMs: vehicle.liveTelemetry ? action.nowMs : null,
        })),
        incidents: openIncidents,
        hazards: recentHazards,
        sentAlerts,
      };
    }
    case 'telemetryReceived':
      return {
        ...state,
        vehicles: state.vehicles.map((vehicle) =>
          vehicle.id === action.telemetry.vehicleId
            ? { ...vehicle, liveTelemetry: action.telemetry, lastHeardMs: action.nowMs }
            : vehicle,
        ),
      };
    case 'hazardRaised':
      if (state.hazards.some(({ id }) => id === action.hazard.id)) return state;
      return { ...state, hazards: [action.hazard, ...state.hazards].slice(0, MAX_HAZARDS) };
    case 'incidentChanged': {
      const { incident } = action;
      if (incident.status === 'RESOLVED') {
        return {
          ...state,
          incidents: state.incidents.filter(({ id }) => id !== incident.id),
          sentAlerts: state.sentAlerts.filter(({ incidentId }) => incidentId !== incident.id),
        };
      }
      const isKnown = state.incidents.some(({ id }) => id === incident.id);
      return {
        ...state,
        incidents: isKnown
          ? state.incidents.map((existing) => (existing.id === incident.id ? incident : existing))
          : [incident, ...state.incidents],
      };
    }
    case 'alertRaised': {
      const { vehicleId, distanceM, incident } = action.alert;
      const alert = { incidentId: incident.id, vehicleId, distanceM };
      const others = state.sentAlerts.filter(
        (sent) => sent.incidentId !== alert.incidentId || sent.vehicleId !== vehicleId,
      );
      return { ...state, sentAlerts: [alert, ...others] };
    }
  }
}
