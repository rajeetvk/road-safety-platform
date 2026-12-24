import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  type GeoPoint,
  type HazardReport,
  type IncidentReport,
  mqttTopics,
  type NearbyAlert,
  type ServerToClientEvents,
  type TelemetryReport,
  type TokenResponse,
} from '@road-safety/contracts';
import { connectAsync, type MqttClient } from 'mqtt';
import { io, type Socket } from 'socket.io-client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { RedisService } from '../src/infrastructure/cache/redis.service.js';
import { AlertsService } from '../src/modules/alerts/alerts.service.js';
import { TEST_PASSWORD } from './global-setup.js';

/*
 * Runs the whole backend against real PostGIS, Redis and Mosquitto:
 * a device publishes over MQTT, and clients must see the result.
 */

const CRASH_SITE: GeoPoint = { lat: 28.6315, lng: 77.2195 };
/** One degree of latitude is about 111.32 km. */
const northOfCrash = (meters: number): GeoPoint => ({
  lat: CRASH_SITE.lat + meters / 111_320,
  lng: CRASH_SITE.lng,
});

const telemetryAt = (position: GeoPoint): TelemetryReport => ({
  position,
  speedKmh: 40,
  headingDeg: 90,
  recordedAt: new Date().toISOString(),
});

const accident = (): IncidentReport => ({
  id: randomUUID(),
  type: 'ACCIDENT',
  origin: 'AUTOMATIC',
  position: CRASH_SITE,
  impactG: 6.2,
  occurredAt: new Date().toISOString(),
});

describe('safety flow', () => {
  let app: INestApplication<Server>;
  let device: MqttClient;
  let operator: TokenResponse;
  let driver: TokenResponse;
  let operatorSocket: Socket<ServerToClientEvents>;
  let driverSocket: Socket<ServerToClientEvents>;

  const api = () => request(app.getHttpServer());

  const signIn = async (username: string): Promise<TokenResponse> => {
    const response = await api()
      .post('/auth/token')
      .send({ username, password: TEST_PASSWORD })
      .expect(200);
    return response.body as TokenResponse;
  };

  const query = async (text: string, token = operator.accessToken) => {
    const response = await api()
      .post('/graphql')
      .auth(token, { type: 'bearer' })
      .send({ query: text });
    return response.body as { data?: Record<string, unknown[]>; errors?: { message: string }[] };
  };

  const publish = (topic: string, payload: unknown) =>
    device.publishAsync(topic, JSON.stringify(payload), { qos: 1 });

  const connectSocket = async (
    token: string,
    listeners: Partial<ServerToClientEvents> = {},
  ): Promise<Socket<ServerToClientEvents>> => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket: Socket<ServerToClientEvents> = io(`http://127.0.0.1:${port}`, {
      auth: { token },
      transports: ['websocket'],
    });
    for (const [name, listener] of Object.entries(listeners)) {
      socket.on(name as keyof ServerToClientEvents, listener);
    }
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  };

  /** Sends a position and waits until the backend has processed it. */
  const driveTo = async (
    vehicleId: string,
    position: GeoPoint,
    recordedAt = new Date().toISOString(),
  ) => {
    const seen = vi.fn();
    operatorSocket.on('telemetry:updated', seen);
    await publish(mqttTopics.telemetry(vehicleId), { ...telemetryAt(position), recordedAt });
    await vi.waitFor(() =>
      expect(seen).toHaveBeenCalledWith(expect.objectContaining({ vehicleId, position })),
    );
    operatorSocket.off('telemetry:updated', seen);
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.startAllMicroservices();
    await app.listen(0);

    device = await connectAsync(process.env.MQTT_URL ?? '', {
      username: process.env.MQTT_USERNAME,
      password: process.env.MQTT_PASSWORD,
    });
    operator = await signIn('operator');
    driver = await signIn('driver101');
    operatorSocket = await connectSocket(operator.accessToken);
    driverSocket = await connectSocket(driver.accessToken);
  });

  afterAll(async () => {
    operatorSocket.disconnect();
    driverSocket.disconnect();
    await device.endAsync();
    await app.close();
  });

  describe('access control', () => {
    it('rejects a wrong password and a missing token', async () => {
      await api().post('/auth/token').send({ username: 'operator', password: 'nope' }).expect(401);
      await api()
        .patch(`/incidents/${randomUUID()}/status`)
        .send({ status: 'RESOLVED' })
        .expect(401);
    });

    it('does not let a driver read the fleet or report for another vehicle', async () => {
      const fleet = await query('{ vehicles { id } }', driver.accessToken);
      expect(fleet.errors).toBeDefined();
      expect(fleet.data?.vehicles).toBeUndefined();

      await api()
        .post('/vehicles/TRK-102/telemetry')
        .auth(driver.accessToken, { type: 'bearer' })
        .send(telemetryAt(CRASH_SITE))
        .expect(403);
    });

    it('disconnects a WebSocket client without a valid token', async () => {
      const socket = await connectSocket('not-a-token');
      await vi.waitFor(() => expect(socket.connected).toBe(false));
      socket.disconnect();
    });
  });

  it('shows a vehicle as online once it sends its position', async () => {
    await driveTo('TRK-101', northOfCrash(400));

    const { data } = await query('{ vehicles { id liveTelemetry { position { lat lng } } } }');
    expect(data?.vehicles).toContainEqual({
      id: 'TRK-101',
      liveTelemetry: { position: northOfCrash(400) },
    });
    expect(data?.vehicles).toContainEqual({ id: 'PHONE-1', liveTelemetry: null });
  });

  it('accepts the same data from the mobile app over REST', async () => {
    await api()
      .post('/vehicles/TRK-101/telemetry')
      .auth(driver.accessToken, { type: 'bearer' })
      .send(telemetryAt(northOfCrash(400)))
      .expect(204);
  });

  it('returns the driven route without impossible jumps', async () => {
    for (const meters of [9_000, 5_000, 5_020, 5_040]) {
      await driveTo('TRK-103', northOfCrash(meters));
    }

    const { data } = await query('{ vehicleTrack(vehicleId: "TRK-103") { lat lng } }');
    expect(data?.vehicleTrack).toEqual([5_000, 5_020, 5_040].map(northOfCrash));
  });

  it('still shows the route after a device sent a time in the future', async () => {
    await driveTo('TRK-103', northOfCrash(9_000), '2099-01-01T00:00:00.000Z');
    for (const meters of [5_000, 5_020]) await driveTo('TRK-103', northOfCrash(meters));

    const { data } = await query('{ vehicleTrack(vehicleId: "TRK-103") { lat lng } }');
    expect(data?.vehicleTrack).toEqual([5_000, 5_020].map(northOfCrash));
  });

  it('forwards a side collision warning to the driver of that vehicle only', async () => {
    const onHazard = vi.fn();
    driverSocket.on('hazard:raised', onHazard);
    const hazard: HazardReport = {
      id: randomUUID(),
      side: 'LEFT',
      severity: 'CRITICAL',
      source: 'PROXIMITY_SENSOR',
      distanceM: 0.4,
      objectLabel: null,
      detectedAt: new Date().toISOString(),
    };
    await publish(mqttTopics.hazards('TRK-102'), { ...hazard, id: randomUUID() });
    await publish(mqttTopics.hazards('TRK-101'), hazard);

    await vi.waitFor(() => expect(onHazard).toHaveBeenCalled());
    expect(onHazard.mock.calls).toEqual([[{ ...hazard, vehicleId: 'TRK-101' }]]);
  });

  it('does not show the driver a warning that arrives late', async () => {
    const [driver, operator] = [vi.fn(), vi.fn()];
    driverSocket.on('hazard:raised', driver);
    operatorSocket.on('hazard:raised', operator);
    const late: HazardReport = {
      id: randomUUID(),
      side: 'RIGHT',
      severity: 'WARNING',
      source: 'CAMERA',
      distanceM: 6,
      objectLabel: 'car',
      detectedAt: new Date(Date.now() - 60_000).toISOString(),
    };
    await publish(mqttTopics.hazards('TRK-101'), late);
    await vi.waitFor(() => expect(operator).toHaveBeenCalledOnce());

    const current = { ...late, id: randomUUID(), detectedAt: new Date().toISOString() };
    await publish(mqttTopics.hazards('TRK-101'), current);
    await vi.waitFor(() => expect(driver).toHaveBeenCalled());
    expect(driver.mock.calls).toEqual([[{ ...current, vehicleId: 'TRK-101' }]]);
  });

  it('alerts vehicles within 1 km once, including one that arrives later', async () => {
    const alerts: NearbyAlert[] = [];
    operatorSocket.on('alert:raised', (alert) => alerts.push(alert));
    const driverAlert = vi.fn();
    driverSocket.on('alert:raised', driverAlert);

    await driveTo('TRK-101', northOfCrash(990));
    await driveTo('TRK-103', northOfCrash(1_020));

    const report = accident();
    await publish(mqttTopics.incidents('TRK-102'), report);
    await vi.waitFor(() => expect(driverAlert).toHaveBeenCalledOnce());
    expect(alerts.map(({ vehicleId }) => vehicleId)).toEqual(['TRK-101']);
    expect(alerts[0]?.distanceM).toBeGreaterThan(950);
    expect(alerts[0]?.distanceM).toBeLessThan(1_000);

    // The other truck drives into the area.
    await driveTo('TRK-103', northOfCrash(800));
    await vi.waitFor(() => expect(alerts).toHaveLength(2));
    expect(alerts[1]?.vehicleId).toBe('TRK-103');

    // Neither a repeated report nor further driving alerts anyone again.
    await publish(mqttTopics.incidents('TRK-102'), report);
    await driveTo('TRK-101', northOfCrash(500));
    await driveTo('TRK-103', northOfCrash(500));
    expect(alerts).toHaveLength(2);

    // A dashboard that is opened later still sees who was warned.
    const { data } = await query('{ sentAlerts { incidentId vehicleId } }');
    expect(data?.sentAlerts).toEqual([
      { incidentId: report.id, vehicleId: 'TRK-103' },
      { incidentId: report.id, vehicleId: 'TRK-101' },
    ]);
  });

  /** Reports an accident and waits until PHONE-1, which is nearby, was alerted. */
  const alertPhone = async (): Promise<string> => {
    const onAlert = vi.fn();
    operatorSocket.on('alert:raised', onAlert);
    await driveTo('PHONE-1', northOfCrash(5_000));
    const report = accident();
    await publish(mqttTopics.incidents('TRK-102'), report);
    await driveTo('PHONE-1', northOfCrash(300));
    await vi.waitFor(() =>
      expect(onAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          vehicleId: 'PHONE-1',
          incident: expect.objectContaining({ id: report.id }) as unknown,
        }),
      ),
    );
    operatorSocket.off('alert:raised', onAlert);
    return report.id;
  };

  it('shows a driver the alerts from while they were offline, until resolved', async () => {
    const incidentId = await alertPhone();
    const onCurrentAlerts = vi.fn<ServerToClientEvents['alerts:current']>();
    const onResolved = vi.fn();
    const { accessToken } = await signIn('phone1');
    const phoneSocket = await connectSocket(accessToken, {
      'alerts:current': onCurrentAlerts,
      'incident:resolved': onResolved,
    });

    await vi.waitFor(() => expect(onCurrentAlerts).toHaveBeenCalledOnce());
    const [alerts = []] = onCurrentAlerts.mock.calls[0] ?? [];
    expect(alerts.map(({ incident }) => incident.id)).toContain(incidentId);
    expect(alerts.every(({ vehicleId }) => vehicleId === 'PHONE-1')).toBe(true);

    await api()
      .patch(`/incidents/${incidentId}/status`)
      .auth(operator.accessToken, { type: 'bearer' })
      .send({ status: 'RESOLVED' })
      .expect(200);
    await vi.waitFor(() => expect(onResolved).toHaveBeenCalledWith(incidentId));
    phoneSocket.disconnect();
  });

  it('sends a driver the open alerts later when the database fails at first', async () => {
    const incidentId = await alertPhone();
    vi.spyOn(app.get(AlertsService), 'listForVehicle').mockRejectedValueOnce(new Error('down'));

    const current = vi.fn<ServerToClientEvents['alerts:current']>();
    const phone = await signIn('phone1');
    const socket = await connectSocket(phone.accessToken, { 'alerts:current': current });
    await vi.waitFor(() => expect(current).toHaveBeenCalled(), 5_000);
    socket.disconnect();
    expect(current.mock.calls[0]?.[0].map(({ incident }) => incident.id)).toContain(incidentId);
  });

  it('keeps alerting and showing incidents while Redis is down', async () => {
    const { client } = app.get(RedisService);
    client.disconnect();
    try {
      const incidentId = await alertPhone();
      const { data } = await query('{ openIncidents { id } vehicles { id } }');
      expect(data?.openIncidents).toContainEqual({ id: incidentId });
      expect(data?.vehicles).toHaveLength(4);
    } finally {
      await client.connect();
    }
  });

  it('lets an operator work through an incident, but not backwards', async () => {
    const report = accident();
    await publish(mqttTopics.incidents('TRK-102'), report);
    await vi.waitFor(async () => {
      const { data } = await query('{ openIncidents { id } }');
      expect(data?.openIncidents).toContainEqual({ id: report.id });
    });

    const setStatus = (status: string) =>
      api()
        .patch(`/incidents/${report.id}/status`)
        .auth(operator.accessToken, { type: 'bearer' })
        .send({ status });
    await setStatus('ACKNOWLEDGED').expect(200);
    await setStatus('ACTIVE').expect(409);
    await setStatus('RESOLVED').expect(200);

    const { data } = await query('{ openIncidents { id } }');
    expect(data?.openIncidents).not.toContainEqual({ id: report.id });
  });

  it('ignores malformed and unknown device messages and keeps working', async () => {
    await device.publishAsync(mqttTopics.telemetry('TRK-101'), 'not json');
    await publish(mqttTopics.telemetry('TRK-101'), { position: { lat: 999, lng: 0 } });
    await publish(mqttTopics.telemetry('UNKNOWN-1'), telemetryAt(CRASH_SITE));
    await driveTo('TRK-101', northOfCrash(450));
  });
});
