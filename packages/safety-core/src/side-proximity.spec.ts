import { describe, expect, it } from 'vitest';
import { classifySideClearance } from './side-proximity.js';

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
