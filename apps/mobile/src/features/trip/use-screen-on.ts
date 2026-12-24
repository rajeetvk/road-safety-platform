import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect } from 'react';

const TAG = 'trip';
const ignore = () => undefined;

/**
 * Keeps the screen on during a trip. When the phone locks itself, the app is
 * paused: no position, no crash detection and no warnings.
 */
export function useScreenOn(isTripRunning: boolean): void {
  useEffect(() => {
    if (!isTripRunning) return;
    const activated = activateKeepAwakeAsync(TAG).catch(ignore); // Not every browser can do it.
    return () => void activated.then(() => deactivateKeepAwake(TAG)).catch(ignore);
  }, [isTripRunning]);
}
