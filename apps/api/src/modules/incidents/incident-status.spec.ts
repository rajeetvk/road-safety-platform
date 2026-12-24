import { describe, expect, it } from 'vitest';
import { canChangeStatus } from './incident-status.js';

describe('canChangeStatus', () => {
  it.each([
    ['ACTIVE', 'ACKNOWLEDGED', true],
    ['ACTIVE', 'RESOLVED', true],
    ['ACKNOWLEDGED', 'RESOLVED', true],
    ['ACKNOWLEDGED', 'ACTIVE', false],
    ['RESOLVED', 'ACTIVE', false],
    ['ACTIVE', 'ACTIVE', false],
  ] as const)('%s -> %s is %s', (from, to, expected) => {
    expect(canChangeStatus(from, to)).toBe(expected);
  });
});
