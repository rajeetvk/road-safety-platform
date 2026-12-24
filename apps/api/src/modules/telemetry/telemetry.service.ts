import { Injectable, NotFoundException } from '@nestjs/common';
import type { GeoPoint, TelemetryReport, VehicleTelemetry } from '@road-safety/contracts';
import { notInFuture } from '../../common/device-time.js';
import { DomainEventBus } from '../../common/events/domain-event-bus.js';
import { DomainEvent } from '../../common/events/domain-events.js';
import { LiveTelemetryCache } from './live-telemetry.cache.js';
import { TelemetryRepository } from './telemetry.repository.js';

@Injectable()
export class TelemetryService {
  constructor(
    private readonly repository: TelemetryRepository,
    private readonly liveCache: LiveTelemetryCache,
    private readonly events: DomainEventBus,
  ) {}

  async record(vehicleId: string, report: TelemetryReport): Promise<void> {
    const recordedAt = notInFuture(report.recordedAt);
    const telemetry: VehicleTelemetry = { ...report, vehicleId, recordedAt };
    const saved = await this.repository.save(telemetry);
    if (!saved) throw new NotFoundException(`Unknown vehicle ${vehicleId}`);

    await this.liveCache.set(telemetry);
    this.events.publish(DomainEvent.TelemetryRecorded, telemetry);
  }

  getTrack(vehicleId: string, minutes: number): Promise<GeoPoint[]> {
    return this.repository.findTrack(vehicleId, minutes);
  }
}
