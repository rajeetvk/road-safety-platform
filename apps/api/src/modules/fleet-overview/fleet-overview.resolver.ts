import { BadRequestException } from '@nestjs/common';
import { Args, ID, Int, Query, Resolver } from '@nestjs/graphql';
import { AlertsService } from '../alerts/alerts.service.js';
import { Roles } from '../auth/access/auth.decorators.js';
import { HazardsService } from '../hazards/hazards.service.js';
import { IncidentsService } from '../incidents/incidents.service.js';
import { TelemetryService } from '../telemetry/telemetry.service.js';
import { VehiclesService } from '../vehicles/vehicles.service.js';
import {
  GeoPointModel,
  HazardModel,
  IncidentModel,
  SentAlertModel,
  VehicleModel,
} from './fleet-overview.models.js';

const MAX_TRACK_MINUTES = 24 * 60;
const MAX_HAZARDS = 100;

/** Everything the dashboard reads, so one request can load the whole screen. */
@Resolver()
@Roles('OPERATOR')
export class FleetOverviewResolver {
  constructor(
    private readonly vehiclesService: VehiclesService,
    private readonly incidents: IncidentsService,
    private readonly alerts: AlertsService,
    private readonly hazards: HazardsService,
    private readonly telemetry: TelemetryService,
  ) {}

  @Query(() => [VehicleModel])
  vehicles(): Promise<VehicleModel[]> {
    return this.vehiclesService.listWithTelemetry();
  }

  @Query(() => [IncidentModel])
  openIncidents(): Promise<IncidentModel[]> {
    return this.incidents.listOpen();
  }

  /** Which vehicles were warned about the open incidents. */
  @Query(() => [SentAlertModel])
  sentAlerts(): Promise<SentAlertModel[]> {
    return this.alerts.listForOpenIncidents();
  }

  @Query(() => [HazardModel])
  recentHazards(
    @Args('limit', { type: () => Int, defaultValue: 20 }) limit: number,
  ): Promise<HazardModel[]> {
    return this.hazards.listRecent(requireInRange('limit', limit, MAX_HAZARDS));
  }

  @Query(() => [GeoPointModel])
  vehicleTrack(
    @Args('vehicleId', { type: () => ID }) vehicleId: string,
    @Args('minutes', { type: () => Int, defaultValue: 15 }) minutes: number,
  ): Promise<GeoPointModel[]> {
    return this.telemetry.getTrack(
      vehicleId,
      requireInRange('minutes', minutes, MAX_TRACK_MINUTES),
    );
  }
}

function requireInRange(name: string, value: number, max: number): number {
  if (value < 1 || value > max) {
    throw new BadRequestException(`${name} must be between 1 and ${max}`);
  }
  return value;
}
