import type { Hazard, HazardSide } from '@road-safety/contracts';
import { formatDistance, formatTime } from '@/lib/format';

const SIDE_LABEL: Record<HazardSide, string> = {
  LEFT: '◀ Left side',
  RIGHT: 'Right side ▶',
  FRONT: '▲ Front',
};

/** Left, right and front collision warnings, newest first. */
export function HazardFeed({ hazards }: { hazards: Hazard[] }) {
  if (hazards.length === 0) {
    return <p className="px-1 text-sm text-muted">No collision warnings yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {hazards.map((hazard) => {
        const isCritical = hazard.severity === 'CRITICAL';
        return (
          <li
            key={hazard.id}
            className={`rounded-md border-l-4 bg-raised px-3 py-2 text-sm ${
              isCritical ? 'border-critical' : 'border-warning'
            }`}
          >
            <div className="flex justify-between gap-2">
              <span className="font-medium">{SIDE_LABEL[hazard.side]}</span>
              <span className="text-xs text-muted tabular-nums">
                {formatTime(hazard.detectedAt)}
              </span>
            </div>
            <p className="text-xs text-muted">
              {isCritical ? 'Critical' : 'Warning'} · {hazard.vehicleId} ·{' '}
              {hazard.objectLabel ?? 'Object'} at {formatDistance(hazard.distanceM)} ·{' '}
              {hazard.source === 'CAMERA' ? 'Camera AI' : 'Side sensor'}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
