import { z } from 'zod';
import { timestampSchema } from './common.js';

export const HAZARD_SIDES = ['LEFT', 'RIGHT', 'FRONT'] as const;
export type HazardSide = (typeof HAZARD_SIDES)[number];

export const HAZARD_SEVERITIES = ['WARNING', 'CRITICAL'] as const;
export type HazardSeverity = (typeof HAZARD_SEVERITIES)[number];

export const HAZARD_SOURCES = ['CAMERA', 'PROXIMITY_SENSOR'] as const;
export type HazardSource = (typeof HAZARD_SOURCES)[number];

/** A collision risk that was detected on the vehicle itself. */
export const hazardReportSchema = z.object({
  /** Created by the device, so a message that is sent twice is stored once. */
  id: z.uuid(),
  side: z.enum(HAZARD_SIDES),
  severity: z.enum(HAZARD_SEVERITIES),
  source: z.enum(HAZARD_SOURCES),
  distanceM: z.number().min(0).max(500),
  /** What the camera saw, for example "car". Proximity sensors cannot tell. */
  objectLabel: z.string().max(40).nullable().default(null),
  detectedAt: timestampSchema,
});
export type HazardReport = z.infer<typeof hazardReportSchema>;

export interface Hazard extends HazardReport {
  vehicleId: string;
}
