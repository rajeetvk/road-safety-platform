import { describe, expect, it } from 'vitest';
import { classifySideClearance, SideMonitor } from './side-proximity.js';

describe('classifySideClearance', () => {
  it.each([
    [0.2, 'CRITICAL'],
    [0.5, 'CRITICAL'],
    [0.51, 'WARNING'],
    [1.0, 'WARNING'],
    [1.01, null],
  ])('classifies %s m as %s', (distanceM, expected) => {
    expect(classifySideClearance(distanceM)).toBe(expected);
  });
});

describe('SideMonitor', () => {
  /** Feeds [milliseconds, metres] readings and returns the reports. */
  const run = (readings: [number, number][]) => {
    const monitor = new SideMonitor();
    return readings.map(([atMs, distanceM]) => monitor.update(distanceM, atMs));
  };

  it('reports an approaching object, and again when it gets worse', () => {
    expect(
      run([
        [0, 3],
        [100, 0.9],
        [200, 0.8],
        [300, 0.4],
      ]),
    ).toEqual([null, 'WARNING', null, 'CRITICAL']);
  });

  it('repeats the warning while the object stays close', () => {
    expect(
      run([
        [0, 0.4],
        [4_999, 0.4],
        [5_000, 0.4],
      ]),
    ).toEqual(['CRITICAL', null, 'CRITICAL']);
  });

  it('stays quiet when an object moves around the limit', () => {
    expect(
      run([
        [0, 0.99],
        [60, 1.01],
        [120, 0.99],
        [180, 1.01],
      ]),
    ).toEqual(['WARNING', null, null, null]);
  });
});
