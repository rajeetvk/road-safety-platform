import type { Hazard, NearbyAlert, ServerToClientEvents } from '@road-safety/contracts';
import { mostUrgent } from '@road-safety/safety-core';
import * as Haptics from 'expo-haptics';
import { useEffect, useEffectEvent, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from '../../config';

/** Longer than the 5 s after which a vehicle repeats a warning that still applies. */
const HAZARD_VISIBLE_MS = 6_000;

/** Vibration is a bonus: not every device has it. */
const vibrate = (type: Haptics.NotificationFeedbackType) =>
  void Haptics.notificationAsync(type).catch(() => undefined);

/** Newest first, and each incident once. */
const mergeAlerts = (newer: NearbyAlert[], older: NearbyAlert[]) => [
  ...newer,
  ...older.filter((alert) => !newer.some(({ incident }) => incident.id === alert.incident.id)),
];

/** Receives warnings and nearby alerts for this driver's vehicle. */
export function useDriverEvents(token: string, onSessionExpired: () => void) {
  const [isConnected, setIsConnected] = useState(false);
  /** The latest warning of each sensor, while it is current. */
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const [alerts, setAlerts] = useState<NearbyAlert[]>([]);

  const handleExpired = useEffectEvent(onSessionExpired);

  useEffect(() => {
    const hideTimers = new Set<ReturnType<typeof setTimeout>>();
    /** An alert can arrive just before the list, which does not contain it yet. */
    let raisedSinceConnect: NearbyAlert[] = [];
    const socket: Socket<ServerToClientEvents> = io(API_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => {
      raisedSinceConnect = [];
      setIsConnected(true);
    });
    socket.on('disconnect', (reason) => {
      setIsConnected(false);
      // The server only closes a connection itself when the token is not valid.
      if (reason === 'io server disconnect') handleExpired();
    });
    socket.on('hazard:raised', (raised) => {
      const isOtherSensor = ({ side, source }: Hazard) =>
        side !== raised.side || source !== raised.source;
      setHazards((current) => [...current.filter(isOtherSensor), raised]);
      vibrate(Haptics.NotificationFeedbackType.Error);
      const timer = setTimeout(() => {
        hideTimers.delete(timer);
        setHazards((current) => current.filter(({ id }) => id !== raised.id));
      }, HAZARD_VISIBLE_MS);
      hideTimers.add(timer);
    });
    socket.on('alerts:current', (current) => setAlerts(mergeAlerts(raisedSinceConnect, current)));
    socket.on('incident:resolved', (incidentId) =>
      setAlerts((current) => current.filter(({ incident }) => incident.id !== incidentId)),
    );
    socket.on('alert:raised', (alert) => {
      raisedSinceConnect = mergeAlerts([alert], raisedSinceConnect);
      setAlerts((current) => mergeAlerts([alert], current));
      vibrate(Haptics.NotificationFeedbackType.Warning);
    });

    return () => {
      hideTimers.forEach(clearTimeout);
      socket.disconnect();
    };
  }, [token]);

  return { isConnected, hazard: mostUrgent(hazards), alerts };
}
