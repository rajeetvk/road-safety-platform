import type { Hazard, Incident, VehicleTelemetry } from '@road-safety/contracts';
import { describe, expect, it } from 'vitest';
import { EMPTY_FLEET, type FleetAction, fleetReducer, isOnline } from './fleet-state';

const telemetry: VehicleTelemetry = {
  vehicleId: 'TRK-101',
  position: { lat: 28.63, lng: 77.22 },
  speedKmh: 45,
  headingDeg: 90,
  recordedAt: '2026-01-01T00:00:00.000Z',
};

const incident: Incident = {
  id: 'incident-1',
  vehicleId: 'TRK-102',
  type: 'ACCIDENT',
  origin: 'AUTOMATIC',
  status: 'ACTIVE',
  position: { lat: 28.61, lng: 77.23 },
  impactG: 6.2,
  occurredAt: '2026-01-01T00:00:00.000Z',
};

const hazard: Hazard = {
  id: 'hazard-1',
  vehicleId: 'TRK-101',
  side: 'LEFT',
  severity: 'WARNING',
  source: 'CAMERA',
  distanceM: 8,
  objectLabel: 'car',
  detectedAt: '2026-01-01T00:00:00.000Z',
};

const loaded = fleetReducer(EMPTY_FLEET, {
  type: 'snapshotLoaded',
  nowMs: 0,
  snapshot: {
    vehicles: [
      { id: 'TRK-101', name: 'Truck', plateNumber: 'X', videoUrl: null, liveTelemetry: null },
    ],
    openIncidents: [],
    recentHazards: [],
    sentAlerts: [],
  },
});

describe('fleetReducer', () => {
  it('marks a vehicle online when it sends a position, and offline after silence', () => {
    const { vehicles } = fleetReducer(loaded, {
      type: 'telemetryReceived',
      telemetry,
      nowMs: 1_000,
    });
    const [vehicle] = vehicles;
    if (!vehicle) throw new Error('vehicle missing');
    expect(vehicle.liveTelemetry).toEqual(telemetry);
    expect(isOnline(vehicle, 30_999)).toBe(true);
    expect(isOnline(vehicle, 31_000)).toBe(false);
  });

  it('adds an incident once, updates it, and removes it with its alerts when resolved', () => {
    let state = fleetReducer(loaded, { type: 'incidentChanged', incident });
    state = fleetReducer(state, {
      type: 'alertRaised',
      alert: { vehicleId: 'TRK-101', distanceM: 620, incident },
    });
    state = fleetReducer(state, {
      type: 'incidentChanged',
      incident: { ...incident, status: 'ACKNOWLEDGED' },
    });
    expect(state.incidents.map(({ status }) => status)).toEqual(['ACKNOWLEDGED']);
    expect(state.sentAlerts).toHaveLength(1);

    state = fleetReducer(state, {
      type: 'incidentChanged',
      incident: { ...incident, status: 'RESOLVED' },
    });
    expect(state.incidents).toEqual([]);
    expect(state.sentAlerts).toEqual([]);
  });

  it('shows an alert or warning once, even if the snapshot already had it', () => {
    const alert = { vehicleId: 'TRK-101', distanceM: 620, incident };
    const actions: FleetAction[] = [
      { type: 'alertRaised', alert },
      { type: 'hazardRaised', hazard },
    ];
    const state = [...actions, ...actions].reduce(fleetReducer, loaded);
    expect(state.sentAlerts).toHaveLength(1);
    expect(state.hazards).toHaveLength(1);
  });

  it('sorts a report that arrives late by the time it happened', () => {
    const earlier = '2025-12-31T23:59:00.000Z';
    const actions: FleetAction[] = [
      { type: 'hazardRaised', hazard },
      { type: 'hazardRaised', hazard: { ...hazard, id: 'late', detectedAt: earlier } },
      { type: 'incidentChanged', incident },
      { type: 'incidentChanged', incident: { ...incident, id: 'late', occurredAt: earlier } },
    ];
    const state = actions.reduce(fleetReducer, loaded);
    expect(state.hazards.map(({ id }) => id)).toEqual(['hazard-1', 'late']);
    expect(state.incidents.map(({ id }) => id)).toEqual(['incident-1', 'late']);
  });
});
