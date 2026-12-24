import { type FleetVehicle, isOnline } from './fleet-state';

interface Props {
  vehicles: FleetVehicle[];
  nowMs: number;
  selectedId: string | null;
  onSelect: (vehicleId: string) => void;
}

export function VehicleList({ vehicles, nowMs, selectedId, onSelect }: Props) {
  return (
    <ul className="space-y-1">
      {vehicles.map((vehicle) => {
        const online = isOnline(vehicle, nowMs);
        return (
          <li key={vehicle.id}>
            <button
              type="button"
              onClick={() => onSelect(vehicle.id)}
              aria-pressed={vehicle.id === selectedId}
              className="flex w-full items-center justify-between rounded-md border border-transparent px-3 py-2 text-left hover:bg-raised aria-pressed:border-accent aria-pressed:bg-raised"
            >
              <span>
                <span className="block text-sm font-medium">{vehicle.id}</span>
                <span className="block text-xs text-muted">{vehicle.plateNumber}</span>
              </span>
              <span className="text-right text-xs">
                <span className="block tabular-nums">
                  {online && vehicle.liveTelemetry
                    ? `${Math.round(vehicle.liveTelemetry.speedKmh)} km/h`
                    : '–'}
                </span>
                <span className="flex items-center justify-end gap-1 text-muted">
                  <span aria-hidden className={online ? 'text-good' : 'text-muted'}>
                    {online ? '●' : '○'}
                  </span>
                  {online ? 'Online' : 'Offline'}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
