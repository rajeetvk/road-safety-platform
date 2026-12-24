import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Incident, IncidentReport, IncidentStatus } from '@road-safety/contracts';
import { notInFuture } from '../../common/device-time.js';
import { DomainEventBus } from '../../common/events/domain-event-bus.js';
import { DomainEvent } from '../../common/events/domain-events.js';
import { canChangeStatus } from './incident-status.js';
import { IncidentsRepository } from './incidents.repository.js';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly repository: IncidentsRepository,
    private readonly events: DomainEventBus,
  ) {}

  /** Stores an accident or fire. Sending the same report again has no effect. */
  async report(vehicleId: string, report: IncidentReport): Promise<void> {
    const occurredAt = notInFuture(report.occurredAt);
    const incident = await this.repository.insert(vehicleId, { ...report, occurredAt });
    if (incident) this.events.publish(DomainEvent.IncidentReported, incident);
  }

  listOpen(): Promise<Incident[]> {
    return this.repository.findOpen();
  }

  async getById(id: string): Promise<Incident> {
    const incident = await this.repository.findById(id);
    if (!incident) throw new NotFoundException(`Unknown incident ${id}`);
    return incident;
  }

  async changeStatus(id: string, status: IncidentStatus): Promise<Incident> {
    const current = await this.getById(id);
    const updated = canChangeStatus(current.status, status)
      ? await this.repository.updateStatus(id, current.status, status)
      : null;
    if (!updated) {
      throw new ConflictException(`Incident cannot change from ${current.status} to ${status}`);
    }
    this.events.publish(DomainEvent.IncidentStatusChanged, updated);
    return updated;
  }
}
