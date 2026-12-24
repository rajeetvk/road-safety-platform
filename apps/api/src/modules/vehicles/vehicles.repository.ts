import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

export interface VehicleRecord {
  id: string;
  name: string;
  plateNumber: string;
  videoUrl: string | null;
}

@Injectable()
export class VehiclesRepository {
  constructor(private readonly db: DatabaseService) {}

  findAll(): Promise<VehicleRecord[]> {
    return this.db.query<VehicleRecord>(
      `SELECT id, name, plate_number AS "plateNumber", video_url AS "videoUrl"
       FROM vehicles ORDER BY id`,
    );
  }
}
