import type { IncidentStatus } from '@road-safety/contracts';

const NEXT_STATUSES: Record<IncidentStatus, readonly IncidentStatus[]> = {
  ACTIVE: ['ACKNOWLEDGED', 'RESOLVED'],
  ACKNOWLEDGED: ['RESOLVED'],
  RESOLVED: [],
};

/** An incident only moves forward: active, then acknowledged, then resolved. */
export function canChangeStatus(from: IncidentStatus, to: IncidentStatus): boolean {
  return NEXT_STATUSES[from].includes(to);
}
