'use client';

import dynamic from 'next/dynamic';
import { GOOGLE_MAPS_API_KEY } from '@/config';
import type { MapProps } from './map-props';

// Leaflet needs the browser window, so it cannot be rendered on the server.
const LeafletMap = dynamic(() => import('./LeafletMap'), { ssr: false });
const GoogleMap = dynamic(() => import('./GoogleMap'), { ssr: false });

/** Google Maps when a key is configured, otherwise OpenStreetMap. */
export function FleetMap(props: MapProps) {
  return GOOGLE_MAPS_API_KEY ? (
    <GoogleMap apiKey={GOOGLE_MAPS_API_KEY} {...props} />
  ) : (
    <LeafletMap {...props} />
  );
}
