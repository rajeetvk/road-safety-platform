import { Controller, UseFilters } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { type HazardReport, hazardReportSchema, MQTT_PATTERNS } from '@road-safety/contracts';
import { MqttExceptionFilter } from '../../common/mqtt/mqtt-exception.filter.js';
import { TopicVehicleId } from '../../common/mqtt/topic-vehicle-id.decorator.js';
import { HazardsService } from './hazards.service.js';

/** Collision warnings from cameras and proximity sensors. */
@Controller()
@UseFilters(MqttExceptionFilter)
export class HazardsMqttController {
  constructor(private readonly hazards: HazardsService) {}

  /** QoS 1: must arrive. A repeated delivery is ignored by its id. */
  @EventPattern<string>(MQTT_PATTERNS.hazards, { qos: 1 })
  async onHazard(
    @TopicVehicleId() vehicleId: string,
    @Payload({ schema: hazardReportSchema }) report: HazardReport,
  ): Promise<void> {
    await this.hazards.record(vehicleId, report);
  }
}
