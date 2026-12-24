'use client';

import { ALERT_RADIUS_M } from '@road-safety/contracts';
import { AdvancedMarker, APIProvider, Circle, Map, Polyline } from '@vis.gl/react-google-maps';
import { GOOGLE_MAP_ID } from '@/config';
import { INITIAL_CENTER, INITIAL_ZOOM, MAP_COLORS, type MapProps } from './map-props';
import { incidentMarkerHtml, vehicleMarkerHtml } from './marker-html';

export default function GoogleMap({
  apiKey,
  vehicles,
  incidents,
  track,
  selectedId,
  onSelect,
}: MapProps & { apiKey: string }) {
  return (
    <APIProvider apiKey={apiKey}>
      <Map
        mapId={GOOGLE_MAP_ID}
        defaultCenter={INITIAL_CENTER}
        defaultZoom={INITIAL_ZOOM}
        colorScheme="DARK"
        disableDefaultUI
        zoomControl
      >
        <Polyline path={track} strokeColor={MAP_COLORS.track} strokeWeight={3} />
        {incidents.map(({ id, position }) => (
          <Circle
            key={id}
            center={position}
            radius={ALERT_RADIUS_M}
            clickable={false}
            strokeColor={MAP_COLORS.incident}
            strokeWeight={1}
            fillColor={MAP_COLORS.incident}
            fillOpacity={0.12}
          />
        ))}
        {incidents.map(({ id, position, type, vehicleId }) => (
          <AdvancedMarker key={id} position={position} title={`${type} ${vehicleId}`}>
            <div dangerouslySetInnerHTML={{ __html: incidentMarkerHtml(type) }} />
          </AdvancedMarker>
        ))}
        {vehicles.map((vehicle) => (
          <AdvancedMarker
            key={vehicle.id}
            position={vehicle.position}
            title={vehicle.id}
            onClick={() => onSelect(vehicle.id)}
          >
            <div
              dangerouslySetInnerHTML={{
                __html: vehicleMarkerHtml(vehicle, vehicle.id === selectedId),
              }}
            />
          </AdvancedMarker>
        ))}
      </Map>
    </APIProvider>
  );
}
