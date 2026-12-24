import { Injectable } from '@nestjs/common';
import type { GeoPoint, VehicleTelemetry } from '@road-safety/contracts';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

/** Vehicles report every second or two, so a longer step was not driven. */
const MAX_DRIVEN_STEP_M = 300;

@Injectable()
export class TelemetryRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Stores the reading and moves the vehicle. Returns false if it is unknown.
   * A device clock can be wrong, so a time in the future is stored as now.
   */
  async save(telemetry: VehicleTelemetry): Promise<boolean> {
    const { vehicleId, position, speedKmh, headingDeg, recordedAt } = telemetry;
    const rows = await this.db.query(
      `WITH point AS (
         SELECT ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography AS position
       ), moved AS (
         UPDATE vehicles SET last_position = point.position, last_seen_at = now()
         FROM point WHERE vehicles.id = $1
         RETURNING vehicles.id
       )
       INSERT INTO telemetry (vehicle_id, position, speed_kmh, heading_deg, recorded_at)
       SELECT moved.id, point.position, $4, $5, LEAST($6::timestamptz, now()) FROM moved, point
       RETURNING id`,
      [vehicleId, position.lng, position.lat, speedKmh, headingDeg, recordedAt],
    );
    return rows.length > 0;
  }

  /**
   * The vehicle's recent route, oldest point first. It starts after the last
   * impossible jump, for example after a GPS error or a simulator restart.
   */
  findTrack(vehicleId: string, minutes: number): Promise<GeoPoint[]> {
    return this.db.query<GeoPoint>(
      `WITH steps AS (
         SELECT position, recorded_at,
                ST_Distance(position, lag(position) OVER (ORDER BY recorded_at)) AS step_m
         FROM telemetry
         WHERE vehicle_id = $1 AND recorded_at > now() - make_interval(mins => $2)
       )
       SELECT ST_Y(position::geometry) AS lat, ST_X(position::geometry) AS lng
       FROM steps
       WHERE recorded_at >= COALESCE(
         (SELECT max(recorded_at) FROM steps WHERE step_m > $3), '-infinity')
       ORDER BY recorded_at`,
      [vehicleId, minutes, MAX_DRIVEN_STEP_M],
    );
  }
}
