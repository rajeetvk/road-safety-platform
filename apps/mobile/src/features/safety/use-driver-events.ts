import type { Hazard, NearbyAlert, ServerToClientEvents } from '@road-safety/contracts';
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
  const [hazard, setHazard] = useState<Hazard | null>(null);
  const [alerts, setAlerts] = useState<NearbyAlert[]>([]);

  const handleExpired = useEffectEvent(onSessionExpired);

  useEffect(() => {
    let visible: Hazard | null = null;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    /** An alert can arrive just before the list, which does not contain it yet. */
    let raisedSinceConnect: NearbyAlert[] = [];
    const showHazard = (next: Hazard | null) => {
      visible = next;
      setHazard(next);
    };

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
      // A less serious warning must not cover a critical one.
      if (visible?.severity === 'CRITICAL' && raised.severity !== 'CRITICAL') return;
      showHazard(raised);
      vibrate(Haptics.NotificationFeedbackType.Error);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => showHazard(null), HAZARD_VISIBLE_MS);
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
      clearTimeout(hideTimer);
      socket.disconnect();
    };
  }, [token]);

  return { isConnected, hazard, alerts };
}
