import type { ServerToClientEvents } from '@road-safety/contracts';
import { useEffect, useReducer, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from '@/config';
import { fetchFleetSnapshot } from '@/lib/api-client';
import { errorMessage } from '@/lib/error-message';
import { setSession } from '@/lib/session';
import { EMPTY_FLEET, type FleetAction, fleetReducer } from './fleet-state';

const RETRY_MS = 5_000;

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

    // Events that arrive while the snapshot loads are applied after it.
    // Otherwise the slightly older snapshot would overwrite them.
    let waiting: FleetAction[] | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const apply = (action: FleetAction) => {
      if (waiting) waiting.push(action);
      else dispatch(action);
    };

    const loadSnapshot = async () => {
      clearTimeout(retryTimer);
      const arrivedMeanwhile: FleetAction[] = [];
      waiting = arrivedMeanwhile;
      try {
        const snapshot = await fetchFleetSnapshot(token);
        if (waiting !== arrivedMeanwhile) return; // A newer connection took over.
        dispatch({ type: 'snapshotLoaded', snapshot, nowMs: Date.now() });
        setError(null);
      } catch (reason) {
        if (waiting !== arrivedMeanwhile) return;
        setError(errorMessage(reason));
        retryTimer = setTimeout(() => void loadSnapshot(), RETRY_MS);
      }
      waiting = null;
      arrivedMeanwhile.forEach(dispatch);
    };

    socket.on('connect', () => {
      setIsConnected(true);
      void loadSnapshot();
    });
    socket.on('disconnect', (reason) => {
      setIsConnected(false);
      // The server only closes a connection itself when the token is not valid.
      if (reason === 'io server disconnect') setSession(null);
    });
    socket.on('telemetry:updated', (telemetry) =>
      apply({ type: 'telemetryReceived', telemetry, nowMs: Date.now() }),
    );
    socket.on('hazard:raised', (hazard) => apply({ type: 'hazardRaised', hazard }));
    socket.on('incident:changed', (incident) => apply({ type: 'incidentChanged', incident }));
    socket.on('alert:raised', (alert) => apply({ type: 'alertRaised', alert }));

    return () => {
      clearTimeout(retryTimer);
      waiting = [];
      socket.disconnect();
    };
  }, [token]);

  return { fleet, isConnected, error };
}
