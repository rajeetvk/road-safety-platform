import { Field, Float, ID, ObjectType } from '@nestjs/graphql';
import type {
  HazardSeverity,
  HazardSide,
  HazardSource,
  IncidentOrigin,
  IncidentStatus,
  IncidentType,
} from '@road-safety/contracts';

@ObjectType()
export class GeoPointModel {
  @Field(() => Float) lat: number;
  @Field(() => Float) lng: number;
}

@ObjectType()
export class TelemetryModel {
  @Field(() => ID) vehicleId: string;
  @Field(() => GeoPointModel) position: GeoPointModel;
  @Field(() => Float) speedKmh: number;
  @Field(() => Float) headingDeg: number;
  @Field(() => String) recordedAt: string;
}

@ObjectType()
export class VehicleModel {
  @Field(() => ID) id: string;
  @Field(() => String) name: string;
  @Field(() => String) plateNumber: string;
  @Field(() => String, { nullable: true }) videoUrl: string | null;
  @Field(() => TelemetryModel, { nullable: true, description: 'Null while offline' })
  liveTelemetry: TelemetryModel | null;
}

@ObjectType()
export class IncidentModel {
  @Field(() => ID) id: string;
  @Field(() => ID) vehicleId: string;
  @Field(() => String) type: IncidentType;
  @Field(() => String) origin: IncidentOrigin;
  @Field(() => String) status: IncidentStatus;
  @Field(() => GeoPointModel) position: GeoPointModel;
  @Field(() => Float, { nullable: true }) impactG: number | null;
  @Field(() => String) occurredAt: string;
}

@ObjectType()
export class HazardModel {
  @Field(() => ID) id: string;
  @Field(() => ID) vehicleId: string;
  @Field(() => String) side: HazardSide;
  @Field(() => String) severity: HazardSeverity;
  @Field(() => String) source: HazardSource;
  @Field(() => Float) distanceM: number;
  @Field(() => String, { nullable: true }) objectLabel: string | null;
  @Field(() => String) detectedAt: string;
}

@ObjectType()
export class SentAlertModel {
  @Field(() => ID) incidentId: string;
  @Field(() => ID, { description: 'The vehicle that was warned' }) vehicleId: string;
  @Field(() => Float) distanceM: number;
}
