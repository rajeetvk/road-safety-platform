/**
 * Side clearance limits in metres.
 * Keep in sync with edge/proximity-sensor/proximity_rules.h.
 */
export const SIDE_WARNING_M = 1.0;
export const SIDE_CRITICAL_M = 0.5;

/** Decides how dangerous the gap to an object beside the vehicle is. */
export function classifySideClearance(distanceM: number): 'WARNING' | 'CRITICAL' | null {
  if (distanceM <= SIDE_CRITICAL_M) return 'CRITICAL';
  if (distanceM <= SIDE_WARNING_M) return 'WARNING';
  return null;
}
