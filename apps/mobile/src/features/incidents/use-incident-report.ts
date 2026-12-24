import type { GeoPoint, IncidentReport } from '@road-safety/contracts';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { sendIncident } from '../../lib/api-client';
import type { DriverSession } from '../../lib/driver-session';

const MAX_ATTEMPTS = 5;
const RETRY_DELAY_MS = 2_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends an accident or fire report and retries on a bad connection.
 * Every attempt uses the same id, so the backend stores the report once.
 */
export function useIncidentReport({ token, vehicleId }: DriverSession) {
  const [status, setStatus] = useState<string | null>(null);

  const report = async (
    details: Pick<IncidentReport, 'type' | 'origin' | 'impactG'>,
    position: GeoPoint,
  ): Promise<void> => {
    const incident: IncidentReport = {
      ...details,
      id: randomUUID(),
      position,
      occurredAt: new Date().toISOString(),
    };
    const name = details.type === 'FIRE' ? 'Fire' : 'Accident';
    setStatus(`Reporting ${name.toLowerCase()}…`);

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        await sendIncident(token, vehicleId, incident);
        setStatus(`${name} reported. The control room has been informed.`);
        return;
      } catch {
        await wait(RETRY_DELAY_MS);
      }
    }
    setStatus(`${name} could not be sent. Please call the emergency services.`);
  };

  return { status, report };
}
