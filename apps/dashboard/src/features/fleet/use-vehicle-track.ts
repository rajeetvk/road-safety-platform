import type { GeoPoint } from '@road-safety/contracts';
import { useEffect, useState } from 'react';
import { fetchVehicleTrack } from '@/lib/api-client';

const REFRESH_MS = 5_000;

/** The route the selected vehicle drove in the last minutes. */
export function useVehicleTrack(token: string, vehicleId: string | null): GeoPoint[] {
  const [track, setTrack] = useState<{ vehicleId: string; points: GeoPoint[] } | null>(null);

  useEffect(() => {
    if (!vehicleId) return;
    let isCurrent = true;
    const refresh = () =>
      fetchVehicleTrack(token, vehicleId).then(
        (points) => isCurrent && setTrack({ vehicleId, points }),
        () => undefined, // The route is optional. The next refresh tries again.
      );
    void refresh();
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      isCurrent = false;
      clearInterval(timer);
    };
  }, [token, vehicleId]);

  return track && track.vehicleId === vehicleId ? track.points : [];
}
