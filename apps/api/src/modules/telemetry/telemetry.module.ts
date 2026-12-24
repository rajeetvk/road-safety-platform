import { Module } from '@nestjs/common';
import { LiveTelemetryCache } from './live-telemetry.cache.js';
import { TelemetryController } from './telemetry.controller.js';
import { TelemetryMqttController } from './telemetry.mqtt-controller.js';
import { TelemetryRepository } from './telemetry.repository.js';
import { TelemetryService } from './telemetry.service.js';

@Module({
  controllers: [TelemetryController, TelemetryMqttController],
  providers: [TelemetryService, TelemetryRepository, LiveTelemetryCache],
  exports: [TelemetryService, LiveTelemetryCache],
})
export class TelemetryModule {}
