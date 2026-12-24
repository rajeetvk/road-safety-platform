// Keep these values in sync with edge/proximity-sensor/proximity_rules.h.

/** Side clearance limits in metres. */
export const SIDE_WARNING_M = 1.0;
export const SIDE_CRITICAL_M = 0.5;
/** A warning is repeated at this interval while the object stays close. */
export const SIDE_REPEAT_MS = 5_000;

/** Decides how dangerous the gap to an object beside the vehicle is. */
export function classifySideClearance(distanceM: number): 'WARNING' | 'CRITICAL' | null {
  if (distanceM <= SIDE_CRITICAL_M) return 'CRITICAL';
  if (distanceM <= SIDE_WARNING_M) return 'WARNING';
  return null;
}

/**
 * Decides when a danger on one side is reported: at once when it appears or gets
 * worse, then at intervals while it lasts. An object that moves around a limit
 * therefore does not cause a new message on every reading.
 */
export class SideMonitor {
  private last: { severity: 'WARNING' | 'CRITICAL'; atMs: number } | null = null;

  /** Returns the severity to report now, or null. */
  update(distanceM: number, nowMs: number): 'WARNING' | 'CRITICAL' | null {
    const severity = classifySideClearance(distanceM);
    if (!severity) return null;

    const gotWorse = severity === 'CRITICAL' && this.last?.severity === 'WARNING';
    if (this.last && !gotWorse && nowMs - this.last.atMs < SIDE_REPEAT_MS) return null;

    this.last = { severity, atMs: nowMs };
    return severity;
  }
}
