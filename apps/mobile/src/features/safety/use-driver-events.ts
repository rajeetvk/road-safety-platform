import type { Hazard, NearbyAlert, ServerToClientEvents } from '@road-safety/contracts';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { API_URL } from '../../config';

const HAZARD_VISIBLE_MS = 4_000;
const MAX_ALERTS = 5;

/** Vibration is a bonus: not every device has it. */
const vibrate = (type: Haptics.NotificationFeedbackType) =>
  void Haptics.notificationAsync(type).catch(() => undefined);

/** Receives warnings and nearby alerts for this driver's vehicle. */
export function useDriverEvents(token: string) {
  const [isConnected, setIsConnected] = useState(false);
  const [hazard, setHazard] = useState<Hazard | null>(null);
  const [alerts, setAlerts] = useState<NearbyAlert[]>([]);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const socket: Socket<ServerToClientEvents> = io(API_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('hazard:raised', (raised) => {
      setHazard(raised);
      vibrate(Haptics.NotificationFeedbackType.Error);
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setHazard(null), HAZARD_VISIBLE_MS);
    });
    socket.on('alert:raised', (alert) => {
      setAlerts((current) => [alert, ...current].slice(0, MAX_ALERTS));
      vibrate(Haptics.NotificationFeedbackType.Warning);
    });

    return () => {
      clearTimeout(hideTimer);
      socket.disconnect();
    };
  }, [token]);

  return { isConnected, hazard, alerts };
}
