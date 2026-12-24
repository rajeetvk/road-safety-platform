import { describe, expect, it } from 'vitest';
import {
  hazardReportSchema,
  mqttTopics,
  telemetryReportSchema,
  vehicleIdFromTopic,
} from './index.js';

describe('vehicleIdFromTopic', () => {
  it('reads the id back from a topic built for that vehicle', () => {
    expect(vehicleIdFromTopic(mqttTopics.telemetry('TRK-101'))).toBe('TRK-101');
  });

  it.each(['vehicles', 'vehicles//telemetry', 'other/TRK-101/telemetry', 'vehicles/a/b/c'])(
    'rejects %s',
    (topic) => {
      expect(vehicleIdFromTopic(topic)).toBeNull();
    },
  );
});

describe('report schemas', () => {
  it('rejects a position that is not on Earth', () => {
    const result = telemetryReportSchema.safeParse({
      position: { lat: 91, lng: 0 },
      speedKmh: 10,
      headingDeg: 0,
      recordedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(result.success).toBe(false);
  });

  it('treats a missing object label as unknown', () => {
    const hazard = hazardReportSchema.parse({
      id: '7f8a5b52-6f0f-4a58-9f0e-3f2f7a9d1c11',
      side: 'LEFT',
      severity: 'WARNING',
      source: 'PROXIMITY_SENSOR',
      distanceM: 0.8,
      detectedAt: '2026-01-01T00:00:00.000Z',
    });
    expect(hazard.objectLabel).toBeNull();
  });
});
