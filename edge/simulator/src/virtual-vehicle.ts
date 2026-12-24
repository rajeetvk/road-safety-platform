import { randomUUID } from 'node:crypto';
import {
  type GeoPoint,
  type HazardReport,
  type IncidentReport,
  mqttTopics,
  type TelemetryReport,
} from '@road-safety/contracts';
import { classifySideClearance, ImpactDetector } from '@road-safety/safety-core';
import { positionOnLoop } from './geo.js';

/** Sends one message. The simulator uses MQTT; tests collect the messages. */
export type Publish = (topic: string, payload: object, qos: 0 | 1) => void;

export interface VehicleOptions {
  id: string;
  route: GeoPoint[];
  /** How far along the route the vehicle starts. */
  startM: number;
  speedKmh: number;
}

type Side = 'LEFT' | 'RIGHT';

const CLEAR_ROAD_M = 5;
const CRASH_FORCE_G = 6.2;
const STOPPED_AFTER_INCIDENT_MS = 60_000;

/**
 * A vehicle with simulated sensors.
 *
 * Only the sensor values are fake. The decisions are made by safety-core, the
 * same code that runs in the mobile app.
 */
export class VirtualVehicle {
  readonly id: string;
  private readonly impactDetector = new ImpactDetector();
  private readonly clearanceM: Record<Side, number> = { LEFT: CLEAR_ROAD_M, RIGHT: CLEAR_ROAD_M };
  private readonly lastSeverity: Record<Side, string | null> = { LEFT: null, RIGHT: null };
  private travelledM: number;
  private stoppedUntilMs = 0;
  private crashPending = false;

  constructor(
    private readonly options: VehicleOptions,
    private readonly publish: Publish,
  ) {
    this.id = options.id;
    this.travelledM = options.startM;
  }

  /** Puts an object beside the vehicle until it is moved away again. */
  setObjectBeside(side: Side, distanceM: number): void {
    this.clearanceM[side] = distanceM;
  }

  clearSides(): void {
    this.clearanceM.LEFT = CLEAR_ROAD_M;
    this.clearanceM.RIGHT = CLEAR_ROAD_M;
  }

  /** Makes the motion sensor read a crash on the next tick. */
  crash(): void {
    this.crashPending = true;
  }

  /** The driver presses the fire button. */
  reportFire(nowMs: number): void {
    this.sendIncident('FIRE', 'MANUAL', null, nowMs);
  }

  /** Advances the vehicle and sends whatever its sensors produce. */
  tick(nowMs: number, elapsedMs: number): void {
    const speedKmh = nowMs < this.stoppedUntilMs ? 0 : this.options.speedKmh;
    this.travelledM += (speedKmh / 3.6) * (elapsedMs / 1_000);

    this.checkSides(nowMs);
    this.checkMotion(nowMs, speedKmh);
    this.sendTelemetry(nowMs, nowMs < this.stoppedUntilMs ? 0 : speedKmh);
  }

  private checkSides(nowMs: number): void {
    for (const side of ['LEFT', 'RIGHT'] as const) {
      const distanceM = this.clearanceM[side];
      const severity = classifySideClearance(distanceM);
      // Warn when the danger level changes, not on every reading.
      if (severity && severity !== this.lastSeverity[side]) {
        const hazard: HazardReport = {
          id: randomUUID(),
          side,
          severity,
          source: 'PROXIMITY_SENSOR',
          distanceM,
          objectLabel: null,
          detectedAt: new Date(nowMs).toISOString(),
        };
        this.publish(mqttTopics.hazards(this.id), hazard, 1);
      }
      this.lastSeverity[side] = severity;
    }
  }

  private checkMotion(nowMs: number, speedKmh: number): void {
    const x = this.crashPending ? CRASH_FORCE_G : 0;
    this.crashPending = false;
    const impactG = this.impactDetector.process({ x, y: 0, z: 1, speedKmh, timestampMs: nowMs });
    if (impactG !== null) this.sendIncident('ACCIDENT', 'AUTOMATIC', impactG, nowMs);
  }

  private sendIncident(
    type: IncidentReport['type'],
    origin: IncidentReport['origin'],
    impactG: number | null,
    nowMs: number,
  ): void {
    this.stoppedUntilMs = nowMs + STOPPED_AFTER_INCIDENT_MS;
    const incident: IncidentReport = {
      id: randomUUID(),
      type,
      origin,
      position: this.location().position,
      impactG,
      occurredAt: new Date(nowMs).toISOString(),
    };
    this.publish(mqttTopics.incidents(this.id), incident, 1);
  }

  private sendTelemetry(nowMs: number, speedKmh: number): void {
    const telemetry: TelemetryReport = {
      ...this.location(),
      speedKmh,
      recordedAt: new Date(nowMs).toISOString(),
    };
    this.publish(mqttTopics.telemetry(this.id), telemetry, 0);
  }

  private location() {
    return positionOnLoop(this.options.route, this.travelledM);
  }
}
