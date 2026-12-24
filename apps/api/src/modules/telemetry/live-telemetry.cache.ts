import { Injectable, Logger } from '@nestjs/common';
import type { VehicleTelemetry } from '@road-safety/contracts';
import { errorText } from '../../common/error-text.js';
import { RedisService } from '../../infrastructure/cache/redis.service.js';

/** A vehicle that has been silent for this long is shown as offline. */
const ONLINE_TTL_SECONDS = 30;

const keyFor = (vehicleId: string) => `telemetry:live:${vehicleId}`;

/**
 * The latest reading of each online vehicle. Entries expire on their own.
 *
 * This only decides who is shown as online. When Redis fails, vehicles look
 * offline, but tracking and alerts must continue, so errors are only logged.
 */
@Injectable()
export class LiveTelemetryCache {
  private readonly logger = new Logger(LiveTelemetryCache.name);

  constructor(private readonly redis: RedisService) {}

  async set(telemetry: VehicleTelemetry): Promise<void> {
    try {
      await this.redis.client.set(
        keyFor(telemetry.vehicleId),
        JSON.stringify(telemetry),
        'EX',
        ONLINE_TTL_SECONDS,
      );
    } catch (error) {
      this.logger.warn(`Online status not saved: ${errorText(error)}`);
    }
  }

  async getMany(vehicleIds: string[]): Promise<Map<string, VehicleTelemetry>> {
    if (vehicleIds.length === 0) return new Map();
    try {
      const values = await this.redis.client.mget(vehicleIds.map(keyFor));
      const readings = values
        .filter((value) => value !== null)
        .map((value) => JSON.parse(value) as VehicleTelemetry);
      return new Map(readings.map((reading) => [reading.vehicleId, reading]));
    } catch (error) {
      this.logger.warn(`Online status not available: ${errorText(error)}`);
      return new Map();
    }
  }
}
