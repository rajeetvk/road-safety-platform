import type { GeoPoint, Incident } from '@road-safety/contracts';

export interface MapVehicle {
  id: string;
  position: GeoPoint;
  headingDeg: number;
  isOnline: boolean;
}

/** Both map implementations take the same input, so they can be swapped. */
export interface MapProps {
  vehicles: MapVehicle[];
  incidents: Incident[];
  /** Recent route of the selected vehicle. */
  track: GeoPoint[];
  selectedId: string | null;
  onSelect: (vehicleId: string) => void;
}

/** Shown until the first vehicle sends its position. */
export const INITIAL_CENTER: GeoPoint = { lat: 28.614, lng: 77.228 };
export const INITIAL_ZOOM = 14;

export const MAP_COLORS = {
  track: '#6aa9ff',
  incident: '#dc3c3d',
} as const;
