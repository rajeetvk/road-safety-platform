interface Danger {
  severity: 'WARNING' | 'CRITICAL';
  distanceM: number;
}

const isMoreUrgent = (a: Danger, b: Danger) =>
  a.severity === b.severity ? a.distanceM < b.distanceM : a.severity === 'CRITICAL';

/**
 * Picks the danger to show when several sensors warn at the same time: critical
 * before warning, then the closest. For equal dangers, the later one in the list.
 */
export function mostUrgent<T extends Danger>(dangers: readonly T[]): T | null {
  return dangers.reduce<T | null>(
    (chosen, danger) => (chosen && isMoreUrgent(chosen, danger) ? chosen : danger),
    null,
  );
}
