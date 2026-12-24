import { Injectable } from '@nestjs/common';
import type { VehicleTelemetry } from '@road-safety/contracts';
import { LiveTelemetryCache } from '../telemetry/live-telemetry.cache.js';
import { type VehicleRecord, VehiclesRepository } from './vehicles.repository.js';

export interface VehicleWithTelemetry extends VehicleRecord {
  /** Null while the vehicle is offline. */
  liveTelemetry: VehicleTelemetry | null;
}

@Injectable()
export class VehiclesService {
  constructor(
    private readonly repository: VehiclesRepository,
    private readonly liveCache: LiveTelemetryCache,
  ) {}

  async listWithTelemetry(): Promise<VehicleWithTelemetry[]> {
    const vehicles = await this.repository.findAll();
    const live = await this.liveCache.getMany(vehicles.map(({ id }) => id));
    return vehicles.map((vehicle) => ({
      ...vehicle,
      liveTelemetry: live.get(vehicle.id) ?? null,
    }));
  }
}
