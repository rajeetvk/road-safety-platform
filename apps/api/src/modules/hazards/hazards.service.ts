import { Injectable } from '@nestjs/common';
import type { Hazard, HazardReport } from '@road-safety/contracts';
import { DomainEventBus } from '../../common/events/domain-event-bus.js';
import { DomainEvent } from '../../common/events/domain-events.js';
import { HazardsRepository } from './hazards.repository.js';

/**
 * Stores and shares collision warnings. The decision to warn is made on the
 * vehicle, so a warning reaches the driver even without a connection.
 */
@Injectable()
export class HazardsService {
  constructor(
    private readonly repository: HazardsRepository,
    private readonly events: DomainEventBus,
  ) {}

  async record(vehicleId: string, report: HazardReport): Promise<void> {
    const hazard: Hazard = { ...report, vehicleId };
    const isNew = await this.repository.insert(hazard);
    if (isNew) this.events.publish(DomainEvent.HazardRaised, hazard);
  }

  listRecent(limit: number): Promise<Hazard[]> {
    return this.repository.findRecent(limit);
  }
}
