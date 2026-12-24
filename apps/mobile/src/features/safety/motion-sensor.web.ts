import type { Motion } from './motion-sensor';

const STANDARD_GRAVITY = 9.80665;

/**
 * Browser version. It uses the devicemotion event directly, because the web
 * version of expo-sensors reports tilt angles instead of acceleration.
 */
export function subscribeToMotion(listener: (motion: Motion) => void): () => void {
  const onMotion = ({ accelerationIncludingGravity: acceleration }: DeviceMotionEvent) => {
    if (!acceleration) return;
    listener({
      x: (acceleration.x ?? 0) / STANDARD_GRAVITY,
      y: (acceleration.y ?? 0) / STANDARD_GRAVITY,
      z: (acceleration.z ?? 0) / STANDARD_GRAVITY,
    });
  };
  window.addEventListener('devicemotion', onMotion);
  return () => window.removeEventListener('devicemotion', onMotion);
}
