import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ALERT_RADIUS_M,
  type Incident,
  type NearbyAlert,
  type VehicleTelemetry,
} from '@road-safety/contracts';
import { DomainEventBus } from '../../common/events/domain-event-bus.js';
import { DomainEvent } from '../../common/events/domain-events.js';
import { IncidentsService } from '../incidents/incidents.service.js';
import { AlertsRepository, type SentAlert } from './alerts.repository.js';

/** Warns vehicles about accidents and fires within 1 km. */
@Injectable()
export class AlertsService {
  constructor(
    private readonly repository: AlertsRepository,
    private readonly incidents: IncidentsService,
    private readonly events: DomainEventBus,
  ) {}

  listForOpenIncidents(): Promise<SentAlert[]> {
    return this.repository.findForOpenIncidents();
  }

  /** What a driver must still know about, for example after a lost connection. */
  async listForVehicle(vehicleId: string): Promise<NearbyAlert[]> {
    const alerts = await this.repository.findForOpenIncidents(vehicleId);
    return Promise.all(
      alerts.map(async ({ incidentId, distanceM }) => ({
        vehicleId,
        distanceM,
        incident: await this.incidents.getById(incidentId),
      })),
    );
  }

  /** Vehicles that are already nearby when the incident happens. */
  @OnEvent(DomainEvent.IncidentReported)
  async alertVehiclesNear(incident: Incident): Promise<void> {
    const alerted = await this.repository.createForVehiclesNear(incident, ALERT_RADIUS_M);
    for (const { vehicleId, distanceM } of alerted) {
      this.events.publish(DomainEvent.AlertRaised, { vehicleId, distanceM, incident });
    }
  }

  /** Vehicles that drive into the area later. */
  @OnEvent(DomainEvent.TelemetryRecorded)
  async alertWhenApproaching(telemetry: VehicleTelemetry): Promise<void> {
    const alerted = await this.repository.createForIncidentsNear(telemetry, ALERT_RADIUS_M);
    for (const { incidentId, distanceM } of alerted) {
      const incident = await this.incidents.getById(incidentId);
      const { vehicleId } = telemetry;
      this.events.publish(DomainEvent.AlertRaised, { vehicleId, distanceM, incident });
    }
  }
}
