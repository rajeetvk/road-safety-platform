import { Controller, UseFilters } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { type IncidentReport, incidentReportSchema, MQTT_PATTERNS } from '@road-safety/contracts';
import { MqttExceptionFilter } from '../../common/mqtt/mqtt-exception.filter.js';
import { TopicVehicleId } from '../../common/mqtt/topic-vehicle-id.decorator.js';
import { IncidentsService } from './incidents.service.js';

/** Accidents and fires reported by vehicles. */
@Controller()
@UseFilters(MqttExceptionFilter)
export class IncidentsMqttController {
  constructor(private readonly incidents: IncidentsService) {}

  /** QoS 1: must arrive. A repeated delivery is ignored by its id. */
  @EventPattern<string>(MQTT_PATTERNS.incidents, { qos: 1 })
  async onIncident(
    @TopicVehicleId() vehicleId: string,
    @Payload({ schema: incidentReportSchema }) report: IncidentReport,
  ): Promise<void> {
    await this.incidents.report(vehicleId, report);
  }
}
