export const formatTime = (timestamp: string) =>
  new Date(timestamp).toLocaleTimeString(undefined, { hour12: false });

export const formatDistance = (meters: number) =>
  meters < 10 ? `${meters.toFixed(1)} m` : `${Math.round(meters)} m`;
