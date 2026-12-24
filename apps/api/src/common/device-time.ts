/**
 * A device clock can be wrong. A time in the future would stay the newest entry
 * for ever, so it is replaced by the current time. The report itself is kept.
 */
export function notInFuture(timestamp: string): string {
  const now = new Date();
  return Date.parse(timestamp) > now.getTime() ? now.toISOString() : timestamp;
}
