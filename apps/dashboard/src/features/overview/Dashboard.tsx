'use client';

import type { TokenResponse } from '@road-safety/contracts';
import { type ReactNode, useState } from 'react';
import { isOnline } from '@/features/fleet/fleet-state';
import { useFleet } from '@/features/fleet/use-fleet';
import { useNow } from '@/features/fleet/use-now';
import { useVehicleTrack } from '@/features/fleet/use-vehicle-track';
import { VehicleList } from '@/features/fleet/VehicleList';
import { HazardFeed } from '@/features/hazards/HazardFeed';
import { IncidentList } from '@/features/incidents/IncidentList';
import { FleetMap } from '@/features/map/FleetMap';
import { LiveVideo } from '@/features/video/LiveVideo';
import { changeIncidentStatus } from '@/lib/api-client';
import { setSession } from '@/lib/session';
import { StatTile } from './StatTile';

/** The control room: connects live data to the panels on the screen. */
export function Dashboard({ session }: { session: TokenResponse }) {
  const token = session.accessToken;
  const { fleet, isConnected, error } = useFleet(token);
  const nowMs = useNow(5_000);
  const [clickedId, setClickedId] = useState<string | null>(null);

  const selected =
    fleet.vehicles.find(({ id }) => id === clickedId) ??
    fleet.vehicles.find((vehicle) => isOnline(vehicle, nowMs)) ??
    fleet.vehicles.at(0) ??
    null;
  const track = useVehicleTrack(token, selected?.id ?? null);

  const onlineCount = fleet.vehicles.filter((vehicle) => isOnline(vehicle, nowMs)).length;
  const activeCount = fleet.incidents.filter(({ status }) => status === 'ACTIVE').length;
  const criticalCount = fleet.hazards.filter(({ severity }) => severity === 'CRITICAL').length;

  const mapVehicles = fleet.vehicles.flatMap((vehicle) =>
    vehicle.liveTelemetry
      ? [
          {
            id: vehicle.id,
            position: vehicle.liveTelemetry.position,
            headingDeg: vehicle.liveTelemetry.headingDeg,
            isOnline: isOnline(vehicle, nowMs),
          },
        ]
      : [],
  );

  return (
    <div className="flex min-h-dvh flex-col gap-3 p-3 lg:h-dvh">
      <header className="flex flex-wrap items-center justify-between gap-3 px-1">
        <h1 className="text-lg font-semibold">Road Safety Control Room</h1>
        <div className="flex items-center gap-4 text-sm text-muted">
          <span role="status">
            <span aria-hidden className={isConnected ? 'text-good' : 'text-critical'}>
              ●
            </span>{' '}
            {isConnected ? 'Live' : 'Reconnecting…'}
          </span>
          <span>{session.user.username}</span>
          <button
            type="button"
            onClick={() => setSession(null)}
            className="rounded border border-line px-2 py-1 text-xs hover:bg-raised"
          >
            Sign out
          </button>
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-md border-l-4 border-critical bg-surface px-3 py-2 text-sm"
        >
          Could not load the fleet: {error}
        </p>
      )}

      <section aria-label="Summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Vehicles online" value={`${onlineCount} / ${fleet.vehicles.length}`} />
        <StatTile
          label="Open incidents"
          value={fleet.incidents.length}
          attention={activeCount > 0 ? `${activeCount} not acknowledged` : null}
        />
        <StatTile
          label="Latest collision warnings"
          value={fleet.hazards.length}
          attention={criticalCount > 0 ? `${criticalCount} critical` : null}
        />
      </section>

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[17rem_minmax(0,1fr)_20rem]">
        <div className="flex min-h-0 flex-col gap-3">
          <Panel title="Vehicles">
            <VehicleList
              vehicles={fleet.vehicles}
              nowMs={nowMs}
              selectedId={selected?.id ?? null}
              onSelect={setClickedId}
            />
          </Panel>
          {selected && (
            <Panel title={`Live video · ${selected.id}`}>
              <LiveVideo key={selected.id} vehicleId={selected.id} url={selected.videoUrl} />
            </Panel>
          )}
        </div>

        <section aria-label="Map" className="h-96 overflow-hidden rounded-xl bg-surface lg:h-auto">
          <FleetMap
            vehicles={mapVehicles}
            incidents={fleet.incidents}
            track={track}
            selectedId={selected?.id ?? null}
            onSelect={setClickedId}
          />
        </section>

        <div className="flex min-h-0 flex-col gap-3">
          <Panel title="Incidents" grow>
            <IncidentList
              incidents={fleet.incidents}
              sentAlerts={fleet.sentAlerts}
              onChangeStatus={async (id, status) => {
                // The screen updates through the live event this causes.
                await changeIncidentStatus(token, id, status);
              }}
            />
          </Panel>
          <Panel title="Collision warnings" grow>
            <HazardFeed hazards={fleet.hazards} />
          </Panel>
        </div>
      </main>
    </div>
  );
}

function Panel({ title, grow, children }: { title: string; grow?: boolean; children: ReactNode }) {
  return (
    <section
      aria-label={title}
      className={`flex min-h-0 flex-col rounded-xl bg-surface p-3 ${grow ? 'flex-1' : ''}`}
    >
      <h2 className="mb-2 px-1 text-sm font-semibold">{title}</h2>
      <div className="min-h-0 overflow-y-auto">{children}</div>
    </section>
  );
}
