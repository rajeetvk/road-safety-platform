export interface MotionSample {
  /** Acceleration in g on each axis. A phone at rest measures about 1 g. */
  x: number;
  y: number;
  z: number;
  speedKmh: number;
  timestampMs: number;
}

export interface ImpactDetectorOptions {
  /** Peak acceleration that counts as a crash. Hard braking stays below 1.5 g. */
  thresholdG: number;
  /** The vehicle must have been this fast shortly before the impact. */
  minSpeedKmh: number;
  /** How far back to look for that speed, because GPS speed lags behind. */
  speedWindowMs: number;
  /** Ignore further impacts for this long, so one crash is reported once. */
  cooldownMs: number;
}

export const DEFAULT_IMPACT_OPTIONS: ImpactDetectorOptions = {
  thresholdG: 4,
  minSpeedKmh: 20,
  speedWindowMs: 5_000,
  cooldownMs: 30_000,
};

/**
 * Detects a crash from motion samples.
 *
 * Requiring recent speed as well as a hard impact stops a dropped phone in a
 * parked vehicle from being reported as an accident.
 */
export class ImpactDetector {
  private readonly options: ImpactDetectorOptions;
  private lastDrivingAtMs = -Infinity;
  private lastImpactAtMs = -Infinity;

  constructor(options: Partial<ImpactDetectorOptions> = {}) {
    this.options = { ...DEFAULT_IMPACT_OPTIONS, ...options };
  }

  /** Returns the impact strength in g when this sample is a crash, else null. */
  process(sample: MotionSample): number | null {
    const { thresholdG, minSpeedKmh, speedWindowMs, cooldownMs } = this.options;

    if (sample.speedKmh >= minSpeedKmh) {
      this.lastDrivingAtMs = sample.timestampMs;
    }

    const impactG = Math.hypot(sample.x, sample.y, sample.z);
    const wasDriving = sample.timestampMs - this.lastDrivingAtMs <= speedWindowMs;
    const coolingDown = sample.timestampMs - this.lastImpactAtMs < cooldownMs;

    if (impactG < thresholdG || !wasDriving || coolingDown) {
      return null;
    }
    this.lastImpactAtMs = sample.timestampMs;
    return impactG;
  }
}
