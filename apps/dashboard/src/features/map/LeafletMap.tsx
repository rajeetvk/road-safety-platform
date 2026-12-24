'use client';

import 'leaflet/dist/leaflet.css';
import { ALERT_RADIUS_M } from '@road-safety/contracts';
import { divIcon } from 'leaflet';
import { Circle, MapContainer, Marker, Polyline, TileLayer } from 'react-leaflet';
import { INITIAL_CENTER, INITIAL_ZOOM, MAP_COLORS, type MapProps } from './map-props';
import { incidentMarkerHtml, vehicleMarkerHtml } from './marker-html';

const icon = (html: string, size: number) =>
  divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

export default function LeafletMap({ vehicles, incidents, track, selectedId, onSelect }: MapProps) {
  return (
    <MapContainer center={INITIAL_CENTER} zoom={INITIAL_ZOOM} className="h-full w-full">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <Polyline positions={track} pathOptions={{ color: MAP_COLORS.track, weight: 3 }} />
      {incidents.map(({ id, position }) => (
        <Circle
          key={id}
          center={position}
          radius={ALERT_RADIUS_M}
          interactive={false}
          pathOptions={{ color: MAP_COLORS.incident, weight: 1, fillOpacity: 0.12 }}
        />
      ))}
      {incidents.map(({ id, position, type, vehicleId }) => (
        <Marker
          key={id}
          position={position}
          icon={icon(incidentMarkerHtml(type), 30)}
          title={`${type} ${vehicleId}`}
        />
      ))}
      {vehicles.map((vehicle) => (
        <Marker
          key={vehicle.id}
          position={vehicle.position}
          icon={icon(vehicleMarkerHtml(vehicle, vehicle.id === selectedId), 32)}
          title={vehicle.id}
          zIndexOffset={1_000}
          eventHandlers={{ click: () => onSelect(vehicle.id) }}
        />
      ))}
    </MapContainer>
  );
}
