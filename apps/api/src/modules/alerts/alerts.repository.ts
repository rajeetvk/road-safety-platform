import { Injectable } from '@nestjs/common';
import type { Incident, VehicleTelemetry } from '@road-safety/contracts';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

/** A vehicle whose last position is older than this is not alerted. */
const MAX_POSITION_AGE = '5 minutes';

export interface AlertedVehicle {
  vehicleId: string;
  distanceM: number;
}

export interface AlertedIncident {
  incidentId: string;
  distanceM: number;
}

export type SentAlert = AlertedVehicle & AlertedIncident;

/**
 * Finds who is near what, using PostGIS distance search.
 * Pairs that were alerted before are skipped, so nobody is alerted twice.
 */
@Injectable()
export class AlertsRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Newest first. Without a vehicle id, for all vehicles. */
  findForOpenIncidents(vehicleId: string | null = null): Promise<SentAlert[]> {
    return this.db.query<SentAlert>(
      `SELECT a.incident_id AS "incidentId", a.vehicle_id AS "vehicleId",
              a.distance_m AS "distanceM"
       FROM incident_alerts a
       JOIN incidents i ON i.id = a.incident_id AND i.status <> 'RESOLVED'
       WHERE $1::text IS NULL OR a.vehicle_id = $1
       ORDER BY a.created_at DESC`,
      [vehicleId],
    );
  }

  /** A new incident happened: which other vehicles are near it now? */
  createForVehiclesNear(incident: Incident, radiusM: number): Promise<AlertedVehicle[]> {
    return this.db.query<AlertedVehicle>(
      `INSERT INTO incident_alerts (incident_id, vehicle_id, distance_m)
       SELECT i.id, v.id, ST_Distance(v.last_position, i.position)
       FROM incidents i
       JOIN vehicles v ON v.id <> i.vehicle_id
        AND ST_DWithin(v.last_position, i.position, $2)
        AND v.last_seen_at > now() - $3::interval
       WHERE i.id = $1
       ON CONFLICT DO NOTHING
       RETURNING vehicle_id AS "vehicleId", distance_m AS "distanceM"`,
      [incident.id, radiusM, MAX_POSITION_AGE],
    );
  }

  /** A vehicle moved: which open incidents has it come close to? */
  createForIncidentsNear(
    { vehicleId, position }: VehicleTelemetry,
    radiusM: number,
  ): Promise<AlertedIncident[]> {
    return this.db.query<AlertedIncident>(
      `WITH here AS (
         SELECT ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography AS position
       )
       INSERT INTO incident_alerts (incident_id, vehicle_id, distance_m)
       SELECT i.id, $1, ST_Distance(here.position, i.position)
       FROM here
       JOIN incidents i ON i.vehicle_id <> $1
        AND i.status <> 'RESOLVED'
        AND ST_DWithin(here.position, i.position, $4)
       ON CONFLICT DO NOTHING
       RETURNING incident_id AS "incidentId", distance_m AS "distanceM"`,
      [vehicleId, position.lng, position.lat, radiusM],
    );
  }
}
