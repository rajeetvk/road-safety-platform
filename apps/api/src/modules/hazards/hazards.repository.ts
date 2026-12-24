import { Injectable } from '@nestjs/common';
import type { Hazard } from '@road-safety/contracts';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

type HazardRow = Omit<Hazard, 'detectedAt'> & { detectedAt: Date };

@Injectable()
export class HazardsRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Returns false when this hazard was already stored. A future time is stored as now. */
  async insert(hazard: Hazard): Promise<boolean> {
    const rows = await this.db.query(
      `INSERT INTO hazards
         (id, vehicle_id, side, severity, source, distance_m, object_label, detected_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, LEAST($8::timestamptz, now()))
       ON CONFLICT (id) DO NOTHING
       RETURNING id`,
      [
        hazard.id,
        hazard.vehicleId,
        hazard.side,
        hazard.severity,
        hazard.source,
        hazard.distanceM,
        hazard.objectLabel,
        hazard.detectedAt,
      ],
    );
    return rows.length > 0;
  }

  async findRecent(limit: number): Promise<Hazard[]> {
    const rows = await this.db.query<HazardRow>(
      `SELECT id, vehicle_id AS "vehicleId", side, severity, source,
              distance_m AS "distanceM", object_label AS "objectLabel", detected_at AS "detectedAt"
       FROM hazards ORDER BY detected_at DESC LIMIT $1`,
      [limit],
    );
    return rows.map((row) => ({ ...row, detectedAt: row.detectedAt.toISOString() }));
  }
}
