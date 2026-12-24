import { describe, expect, it } from 'vitest';
import { mostUrgent } from './urgency.js';

const personFarAway = { severity: 'WARNING', distanceM: 9.5 } as const;
const carBeside = { severity: 'WARNING', distanceM: 0.8 } as const;
const criticalCar = { severity: 'CRITICAL', distanceM: 4.8 } as const;

describe('mostUrgent', () => {
  it('prefers the closest danger, whatever arrived last', () => {
    expect(mostUrgent([carBeside, personFarAway])).toBe(carBeside);
    expect(mostUrgent([personFarAway, carBeside])).toBe(carBeside);
  });

  it('prefers a critical danger over a closer warning', () => {
    expect(mostUrgent([carBeside, criticalCar, personFarAway])).toBe(criticalCar);
  });

  it('returns null without a danger', () => {
    expect(mostUrgent([])).toBeNull();
  });
});
