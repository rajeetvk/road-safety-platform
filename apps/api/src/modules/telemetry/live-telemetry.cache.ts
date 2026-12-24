import { Injectable } from '@nestjs/common';
import type { VehicleTelemetry } from '@road-safety/contracts';
import { RedisService } from '../../infrastructure/cache/redis.service.js';

/** A vehicle that has been silent for this long is shown as offline. */
const ONLINE_TTL_SECONDS = 30;

const keyFor = (vehicleId: string) => `telemetry:live:${vehicleId}`;

/** The latest reading of each online vehicle. Entries expire on their own. */
@Injectable()
export class LiveTelemetryCache {
  constructor(private readonly redis: RedisService) {}

  async set(telemetry: VehicleTelemetry): Promise<void> {
    await this.redis.client.set(
      keyFor(telemetry.vehicleId),
      JSON.stringify(telemetry),
      'EX',
      ONLINE_TTL_SECONDS,
    );
  }

  async getMany(vehicleIds: string[]): Promise<Map<string, VehicleTelemetry>> {
    if (vehicleIds.length === 0) return new Map();
    const values = await this.redis.client.mget(vehicleIds.map(keyFor));
    const readings = values
      .filter((value) => value !== null)
      .map((value) => JSON.parse(value) as VehicleTelemetry);
    return new Map(readings.map((reading) => [reading.vehicleId, reading]));
  }
}
