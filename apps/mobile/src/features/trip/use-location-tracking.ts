import type { TelemetryReport } from '@road-safety/contracts';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { sendTelemetry } from '../../lib/api-client';
import type { DriverSession } from '../../lib/driver-session';
import { errorMessage } from '../../lib/error-message';

const UPDATE_INTERVAL_MS = 2_000;
/** Without a new position for this long, the driver is told that GPS is missing. */
const GPS_TIMEOUT_MS = 10_000;

/** Phones report -1 or null when speed or heading is unknown. */
const knownOrZero = (value: number | null) => (value !== null && value >= 0 ? value : 0);

const toTelemetry = ({ coords, timestamp }: Location.LocationObject): TelemetryReport => ({
  position: { lat: coords.latitude, lng: coords.longitude },
  speedKmh: Math.min(knownOrZero(coords.speed) * 3.6, 400),
  headingDeg: knownOrZero(coords.heading) % 360,
  recordedAt: new Date(timestamp).toISOString(),
});

/**
 * Shares the phone's GPS position with the backend while a trip is running.
 * `problem` says why the position is not being shared at the moment.
 */
export function useLocationTracking({ token, vehicleId }: DriverSession, isTripRunning: boolean) {
  const [latest, setLatest] = useState<TelemetryReport | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (!isTripRunning) return;
    let isCurrent = true;
    let subscription: Location.LocationSubscription | null = null;
    let gpsTimer: ReturnType<typeof setTimeout> | undefined;

    const expectNextPosition = () => {
      clearTimeout(gpsTimer);
      gpsTimer = setTimeout(() => setProblem('There is no GPS signal.'), GPS_TIMEOUT_MS);
    };

    const onLocation = (location: Location.LocationObject) => {
      if (!isCurrent) return;
      const report = toTelemetry(location);
      setLatest(report);
      expectNextPosition();
      sendTelemetry(token, vehicleId, report).then(
        () => isCurrent && setProblem(null),
        (reason: unknown) => isCurrent && setProblem(errorMessage(reason)),
      );
    };

    const start = async () => {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) throw new Error('Location permission is needed to start a trip.');
      const started = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: UPDATE_INTERVAL_MS, distanceInterval: 0 },
        onLocation,
      );
      // The trip may have been stopped while the permission dialog was open.
      if (!isCurrent) {
        started.remove();
        return;
      }
      subscription = started;
      expectNextPosition();
    };
    start().catch((reason: unknown) => isCurrent && setProblem(errorMessage(reason)));

    return () => {
      isCurrent = false;
      clearTimeout(gpsTimer);
      subscription?.remove();
      setLatest(null);
      setProblem(null);
    };
  }, [isTripRunning, token, vehicleId]);

  return { latest, problem };
}
