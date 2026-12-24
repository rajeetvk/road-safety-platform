import { describe, expect, it } from 'vitest';
import { distanceM, headingDeg, positionOnLoop } from './geo.js';

const origin = { lat: 0, lng: 0 };
const north = { lat: 0.01, lng: 0 };
const east = { lat: 0, lng: 0.01 };

describe('geo', () => {
  it('measures distance and heading', () => {
    expect(distanceM(origin, north)).toBeCloseTo(1_112, 0);
    expect(headingDeg(origin, north)).toBeCloseTo(0);
    expect(headingDeg(origin, east)).toBeCloseTo(90);
    expect(headingDeg(north, origin)).toBeCloseTo(180);
  });

  it('moves along the loop and starts again at the end', () => {
    const loop = [origin, north, origin];
    const legM = distanceM(origin, north);
    expect(positionOnLoop(loop, legM / 2).position.lat).toBeCloseTo(0.005);
    expect(positionOnLoop(loop, legM * 1.5).headingDeg).toBeCloseTo(180);
    expect(positionOnLoop(loop, legM * 2.5).position.lat).toBeCloseTo(0.005);
  });
});
