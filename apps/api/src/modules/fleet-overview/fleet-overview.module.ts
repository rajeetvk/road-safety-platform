import { Module } from '@nestjs/common';
import { AlertsModule } from '../alerts/alerts.module.js';
import { HazardsModule } from '../hazards/hazards.module.js';
import { IncidentsModule } from '../incidents/incidents.module.js';
import { TelemetryModule } from '../telemetry/telemetry.module.js';
import { VehiclesModule } from '../vehicles/vehicles.module.js';
import { FleetOverviewResolver } from './fleet-overview.resolver.js';

@Module({
  imports: [VehiclesModule, IncidentsModule, AlertsModule, HazardsModule, TelemetryModule],
  providers: [FleetOverviewResolver],
})
export class FleetOverviewModule {}
