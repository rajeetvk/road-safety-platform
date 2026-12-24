import { Injectable } from '@nestjs/common';
import type { Incident, IncidentReport, IncidentStatus } from '@road-safety/contracts';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

interface IncidentRow extends Omit<Incident, 'position' | 'occurredAt'> {
  lat: number;
  lng: number;
  occurredAt: Date;
}

const INCIDENT_COLUMNS = `
  id, vehicle_id AS "vehicleId", type, origin, status, impact_g AS "impactG",
  ST_Y(position::geometry) AS lat, ST_X(position::geometry) AS lng,
  occurred_at AS "occurredAt"`;

function toIncident({ lat, lng, occurredAt, ...row }: IncidentRow): Incident {
  return { ...row, position: { lat, lng }, occurredAt: occurredAt.toISOString() };
}

@Injectable()
export class IncidentsRepository {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Returns null when an incident with this id was already stored. A wrong clock
   * must not stop an accident report, so a future time is stored as now.
   */
  async insert(vehicleId: string, report: IncidentReport): Promise<Incident | null> {
    const [row] = await this.db.query<IncidentRow>(
      `INSERT INTO incidents (id, vehicle_id, type, origin, position, impact_g, occurred_at)
       VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, $7,
               LEAST($8::timestamptz, now()))
       ON CONFLICT (id) DO NOTHING
       RETURNING ${INCIDENT_COLUMNS}`,
      [
        report.id,
        vehicleId,
        report.type,
        report.origin,
        report.position.lng,
        report.position.lat,
        report.impactG,
        report.occurredAt,
      ],
    );
    return row ? toIncident(row) : null;
  }

  async findById(id: string): Promise<Incident | null> {
    const [row] = await this.db.query<IncidentRow>(
      `SELECT ${INCIDENT_COLUMNS} FROM incidents WHERE id = $1`,
      [id],
    );
    return row ? toIncident(row) : null;
  }

  async findOpen(): Promise<Incident[]> {
    const rows = await this.db.query<IncidentRow>(
      `SELECT ${INCIDENT_COLUMNS} FROM incidents
       WHERE status <> 'RESOLVED' ORDER BY occurred_at DESC`,
    );
    return rows.map(toIncident);
  }

  /** Returns null when someone else changed the status in the meantime. */
  async updateStatus(
    id: string,
    from: IncidentStatus,
    to: IncidentStatus,
  ): Promise<Incident | null> {
    const [row] = await this.db.query<IncidentRow>(
      `UPDATE incidents SET status = $3, updated_at = now()
       WHERE id = $1 AND status = $2
       RETURNING ${INCIDENT_COLUMNS}`,
      [id, from, to],
    );
    return row ? toIncident(row) : null;
  }
}
