import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { DomainEventsModule } from './common/events/domain-events.module.js';
import { envSchema } from './config/env.js';
import { InfrastructureModule } from './infrastructure/infrastructure.module.js';
import { AlertsModule } from './modules/alerts/alerts.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { FleetOverviewModule } from './modules/fleet-overview/fleet-overview.module.js';
import { HazardsModule } from './modules/hazards/hazards.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { IncidentsModule } from './modules/incidents/incidents.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { RealtimeModule } from './modules/realtime/realtime.module.js';
import { TelemetryModule } from './modules/telemetry/telemetry.module.js';
import { VehiclesModule } from './modules/vehicles/vehicles.module.js';

@Module({
  imports: [
    // Foundation
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../../.env',
      validationSchema: envSchema,
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      includeStacktraceInErrorResponses: false,
    }),
    DomainEventsModule,
    InfrastructureModule,
    // Features
    AuthModule,
    VehiclesModule,
    TelemetryModule,
    HazardsModule,
    IncidentsModule,
    AlertsModule,
    NotificationsModule,
    RealtimeModule,
    FleetOverviewModule,
    HealthModule,
  ],
})
export class AppModule {}
