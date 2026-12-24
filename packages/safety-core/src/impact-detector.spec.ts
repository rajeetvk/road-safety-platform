import { describe, expect, it } from 'vitest';
import { ImpactDetector, type MotionSample } from './impact-detector.js';

const sample = (overrides: Partial<MotionSample> = {}): MotionSample => ({
  x: 0,
  y: 0,
  z: 1,
  speedKmh: 50,
  timestampMs: 0,
  ...overrides,
});

describe('ImpactDetector', () => {
  it('reports a hard impact while driving', () => {
    expect(new ImpactDetector().process(sample({ x: 6 }))).toBeCloseTo(6.08, 2);
  });

  it('ignores normal driving and hard braking', () => {
    const detector = new ImpactDetector();
    expect(detector.process(sample())).toBeNull();
    expect(detector.process(sample({ x: 1.2 }))).toBeNull();
  });

  it('ignores a dropped phone in a parked vehicle', () => {
    expect(new ImpactDetector().process(sample({ x: 8, speedKmh: 0 }))).toBeNull();
  });

  it('still reports the crash when GPS already shows the vehicle as stopped', () => {
    const detector = new ImpactDetector();
    detector.process(sample({ timestampMs: 0 }));
    expect(detector.process(sample({ x: 6, speedKmh: 0, timestampMs: 2_000 }))).not.toBeNull();
  });

  it('reports one crash once, then recovers after the cooldown', () => {
    const detector = new ImpactDetector();
    expect(detector.process(sample({ x: 6, timestampMs: 0 }))).not.toBeNull();
    expect(detector.process(sample({ x: 6, timestampMs: 500 }))).toBeNull();
    expect(detector.process(sample({ x: 6, timestampMs: 30_000 }))).not.toBeNull();
  });
});
