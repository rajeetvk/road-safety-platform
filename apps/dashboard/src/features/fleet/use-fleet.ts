import type { ServerToClientEvents } from '@road-safety/contracts';
import { useEffect, useReducer, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from '@/config';
import { fetchFleetSnapshot } from '@/lib/api-client';
import { errorMessage } from '@/lib/error-message';
import { EMPTY_FLEET, fleetReducer } from './fleet-state';

/**
 * Keeps the fleet up to date: loads everything once per connection, then
 * applies live events. Reloading after a reconnect fills any gap.
 */
export function useFleet(token: string) {
  const [fleet, dispatch] = useReducer(fleetReducer, EMPTY_FLEET);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket: Socket<ServerToClientEvents> = io(API_URL, { auth: { token } });

    socket.on('connect', () => {
      setIsConnected(true);
      fetchFleetSnapshot(token).then(
        (snapshot) => {
          setError(null);
          dispatch({ type: 'snapshotLoaded', snapshot, nowMs: Date.now() });
        },
        (reason: unknown) => setError(errorMessage(reason)),
      );
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('telemetry:updated', (telemetry) =>
      dispatch({ type: 'telemetryReceived', telemetry, nowMs: Date.now() }),
    );
    socket.on('hazard:raised', (hazard) => dispatch({ type: 'hazardRaised', hazard }));
    socket.on('incident:changed', (incident) => dispatch({ type: 'incidentChanged', incident }));
    socket.on('alert:raised', (alert) => dispatch({ type: 'alertRaised', alert }));

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return { fleet, isConnected, error };
}
