import { Accelerometer } from 'expo-sensors';

/** Acceleration in g, including gravity: a phone at rest measures about 1 g. */
export interface Motion {
  x: number;
  y: number;
  z: number;
}

const SAMPLE_INTERVAL_MS = 50;

/** Reads the phone's motion sensor. Returns a function that stops it. */
export function subscribeToMotion(listener: (motion: Motion) => void): () => void {
  Accelerometer.setUpdateInterval(SAMPLE_INTERVAL_MS);
  const subscription = Accelerometer.addListener(listener);
  return () => subscription.remove();
}
