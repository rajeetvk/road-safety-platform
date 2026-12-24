import { Controller, UseFilters } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { MQTT_PATTERNS, type TelemetryReport, telemetryReportSchema } from '@road-safety/contracts';
import { MqttExceptionFilter } from '../../common/mqtt/mqtt-exception.filter.js';
import { TopicVehicleId } from '../../common/mqtt/topic-vehicle-id.decorator.js';
import { TelemetryService } from './telemetry.service.js';

/** GPS readings from vehicles. */
@Controller()
@UseFilters(MqttExceptionFilter)
export class TelemetryMqttController {
  constructor(private readonly telemetry: TelemetryService) {}

  /** QoS 0: a lost reading does not matter, the next one follows shortly. */
  @EventPattern<string>(MQTT_PATTERNS.telemetry, { qos: 0 })
  async onTelemetry(
    @TopicVehicleId() vehicleId: string,
    @Payload({ schema: telemetryReportSchema }) report: TelemetryReport,
  ): Promise<void> {
    await this.telemetry.record(vehicleId, report);
  }
}
