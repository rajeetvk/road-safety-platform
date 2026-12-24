import { z } from 'zod';
import { geoPointSchema, timestampSchema } from './common.js';

/** One GPS reading sent by a vehicle or phone. */
export const telemetryReportSchema = z.object({
  position: geoPointSchema,
  speedKmh: z.number().min(0).max(400),
  headingDeg: z.number().min(0).max(360),
  recordedAt: timestampSchema,
});
export type TelemetryReport = z.infer<typeof telemetryReportSchema>;

export interface VehicleTelemetry extends TelemetryReport {
  vehicleId: string;
}
