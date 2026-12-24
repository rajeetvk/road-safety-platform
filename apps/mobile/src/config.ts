import Constants from 'expo-constants';

/** The computer running the Expo server, as seen from the phone. */
const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';

export const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${devHost}:4000`;

/** The camera unit is in the same vehicle, so the phone connects to it directly. */
export const VIDEO_URL = process.env.EXPO_PUBLIC_VIDEO_URL || `http://${devHost}:8090/stream.mjpg`;

export const CRASH_MIN_SPEED_KMH = Number(process.env.EXPO_PUBLIC_CRASH_MIN_SPEED_KMH || 20);
