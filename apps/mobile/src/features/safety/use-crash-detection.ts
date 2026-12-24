import { ImpactDetector } from '@road-safety/safety-core';
import { useEffect, useEffectEvent } from 'react';
import { CRASH_MIN_SPEED_KMH } from '../../config';
import { type Motion, subscribeToMotion } from './motion-sensor';

/**
 * Watches the motion sensor while a trip is running. The decision is made on
 * the phone, so it also works without a connection.
 */
export function useCrashDetection(
  isTripRunning: boolean,
  speedKmh: number,
  onCrash: (impactG: number) => void,
): void {
  // Always uses the newest speed and callback without restarting the sensor.
  const processSample = useEffectEvent((detector: ImpactDetector, motion: Motion) => {
    const impactG = detector.process({ ...motion, speedKmh, timestampMs: Date.now() });
    if (impactG !== null) onCrash(impactG);
  });

  useEffect(() => {
    if (!isTripRunning) return;
    const detector = new ImpactDetector({ minSpeedKmh: CRASH_MIN_SPEED_KMH });
    return subscribeToMotion((motion) => processSample(detector, motion));
  }, [isTripRunning]);
}
