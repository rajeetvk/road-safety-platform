import { describe, expect, it } from 'vitest';
import { notInFuture } from './device-time.js';
import { errorText } from './error-text.js';

describe('notInFuture', () => {
  it('replaces a future time and keeps any other', () => {
    expect(Date.parse(notInFuture('2099-01-01T00:00:00.000Z'))).toBeLessThanOrEqual(Date.now());
    expect(notInFuture('2026-01-01T00:00:00.000Z')).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('errorText', () => {
  it('finds the reason of a failed connection', () => {
    const refused = new AggregateError([new Error('refused ::1'), new Error('refused 127.0.0.1')]);
    expect(errorText(refused)).toBe('refused ::1, refused 127.0.0.1');
    expect(errorText(new Error('broken'))).toBe('broken');
    expect(errorText('text')).toBe('text');
  });
});
