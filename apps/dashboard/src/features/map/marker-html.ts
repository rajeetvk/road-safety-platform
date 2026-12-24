import type { IncidentType } from '@road-safety/contracts';
import type { MapVehicle } from './map-props';

/** Vehicle ids only contain letters, digits, "-" and "_", so they are safe here. */
export function vehicleMarkerHtml(vehicle: MapVehicle, isSelected: boolean): string {
  const fill = vehicle.isOnline ? '#6aa9ff' : '#9c9c9c';
  const ring = isSelected ? '#ffffff' : '#0f0f0f';
  return `
    <div style="position:relative;width:32px;height:32px">
      <svg viewBox="0 0 32 32" width="32" height="32"
           style="transform:rotate(${Math.round(vehicle.headingDeg)}deg)">
        <path d="M16 3 26 27l-10-6-10 6z" fill="${fill}" stroke="${ring}" stroke-width="2"/>
      </svg>
      <span style="position:absolute;top:32px;left:50%;transform:translateX(-50%);
                   padding:1px 6px;border-radius:4px;background:#0f0f0f;color:#efefef;
                   font:600 11px system-ui;white-space:nowrap">${vehicle.id}</span>
    </div>`;
}

export function incidentMarkerHtml(type: IncidentType): string {
  const icon = type === 'FIRE' ? '🔥' : '⚠';
  return `
    <div style="width:30px;height:30px;border-radius:50%;background:#dc3c3d;color:#fff;
                border:2px solid #fff;display:grid;place-items:center;font-size:15px">${icon}</div>`;
}
