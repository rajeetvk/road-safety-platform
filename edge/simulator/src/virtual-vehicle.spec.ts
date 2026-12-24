import {
  hazardReportSchema,
  incidentReportSchema,
  telemetryReportSchema,
} from '@road-safety/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { VirtualVehicle } from './virtual-vehicle.js';

describe('VirtualVehicle', () => {
  let sent: { channel: string; payload: object }[];
  let vehicle: VirtualVehicle;
  let nowMs: number;

  const tick = () => {
    nowMs += 1_000;
    vehicle.tick(nowMs, 1_000);
  };
  const messages = (channel: string) =>
    sent.filter((message) => message.channel === channel).map(({ payload }) => payload);

  beforeEach(() => {
    sent = [];
    nowMs = Date.UTC(2026, 0, 1);
    vehicle = new VirtualVehicle(
      {
        id: 'T-1',
        route: [
          { lat: 28.6, lng: 77.2 },
          { lat: 28.7, lng: 77.2 },
        ],
        startM: 0,
        speedKmh: 36,
      },
      (topic, payload) => sent.push({ channel: topic.split('/')[2] ?? '', payload }),
    );
  });

  it('sends a valid position on every tick and moves', () => {
    tick();
    tick();
    const [first, second] = messages('telemetry').map((payload) =>
      telemetryReportSchema.parse(payload),
    );
    expect(second?.position.lat).toBeGreaterThan(first?.position.lat ?? Infinity);
  });

  it('warns once per danger level when an object comes closer', () => {
    vehicle.setObjectBeside('LEFT', 0.8);
    tick();
    tick();
    vehicle.setObjectBeside('LEFT', 0.3);
    tick();
    const hazards = messages('hazards').map((payload) => hazardReportSchema.parse(payload));
    expect(hazards.map(({ side, severity }) => `${side} ${severity}`)).toEqual([
      'LEFT WARNING',
      'LEFT CRITICAL',
    ]);
  });

  it('detects its own crash, reports it once and stops', () => {
    tick();
    vehicle.crash();
    tick();
    tick();
    const incidents = messages('incidents').map((payload) => incidentReportSchema.parse(payload));
    expect(incidents).toHaveLength(1);
    expect(incidents[0]).toMatchObject({ type: 'ACCIDENT', origin: 'AUTOMATIC' });
    expect(messages('telemetry').at(-1)).toMatchObject({ speedKmh: 0 });
  });
});
