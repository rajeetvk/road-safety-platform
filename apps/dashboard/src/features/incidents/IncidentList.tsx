'use client';

import type { Incident, IncidentStatus, IncidentType } from '@road-safety/contracts';
import { useState } from 'react';
import type { SentAlert } from '@/lib/api-client';
import { errorMessage } from '@/lib/error-message';
import { formatDistance, formatTime } from '@/lib/format';

const TYPE_LABEL: Record<IncidentType, string> = { ACCIDENT: '⚠ Accident', FIRE: '🔥 Fire' };

interface Props {
  incidents: Incident[];
  sentAlerts: SentAlert[];
  onChangeStatus: (incidentId: string, status: IncidentStatus) => Promise<void>;
}

/** Open accidents and fires, with the vehicles that were warned about them. */
export function IncidentList({ incidents, sentAlerts, onChangeStatus }: Props) {
  if (incidents.length === 0) {
    return <p className="px-1 text-sm text-muted">No open incidents.</p>;
  }
  return (
    <ul className="space-y-2">
      {incidents.map((incident) => (
        <IncidentCard
          key={incident.id}
          incident={incident}
          warned={sentAlerts.filter(({ incidentId }) => incidentId === incident.id)}
          onChangeStatus={(status) => onChangeStatus(incident.id, status)}
        />
      ))}
    </ul>
  );
}

interface CardProps {
  incident: Incident;
  warned: SentAlert[];
  onChangeStatus: (status: IncidentStatus) => Promise<void>;
}

function IncidentCard({ incident, warned, onChangeStatus }: CardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = async (status: IncidentStatus) => {
    setIsSaving(true);
    setError(null);
    try {
      await onChangeStatus(status);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setIsSaving(false);
    }
  };

  const isActive = incident.status === 'ACTIVE';
  return (
    <li
      className={`rounded-md border-l-4 bg-raised p-3 text-sm ${
        isActive ? 'border-critical' : 'border-warning'
      }`}
    >
      <div className="flex justify-between gap-2">
        <span className="font-semibold">
          {TYPE_LABEL[incident.type]} · {incident.vehicleId}
        </span>
        <span className="text-xs text-muted tabular-nums">{formatTime(incident.occurredAt)}</span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {isActive ? 'Active' : 'Acknowledged'} ·{' '}
        {incident.origin === 'AUTOMATIC' ? 'Detected automatically' : 'Reported by driver'}
        {incident.impactG !== null && ` · Impact ${incident.impactG.toFixed(1)} g`}
      </p>
      <p className="mt-2 text-xs">
        <span className="text-muted">Warned within 1 km: </span>
        {warned.length === 0
          ? 'nobody nearby'
          : warned
              .map(({ vehicleId, distanceM }) => `${vehicleId} (${formatDistance(distanceM)})`)
              .join(', ')}
      </p>
      <div className="mt-3 flex gap-2">
        {isActive && (
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void change('ACKNOWLEDGED')}
            className="rounded border border-line px-2 py-1 text-xs hover:bg-surface disabled:opacity-60"
          >
            Acknowledge
          </button>
        )}
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void change('RESOLVED')}
          className="rounded border border-line px-2 py-1 text-xs hover:bg-surface disabled:opacity-60"
        >
          Resolve
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-xs">
          {error}
        </p>
      )}
    </li>
  );
}
