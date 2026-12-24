import { z } from 'zod';
import { geoPointSchema, timestampSchema } from './common.js';

export const INCIDENT_TYPES = ['ACCIDENT', 'FIRE'] as const;
export type IncidentType = (typeof INCIDENT_TYPES)[number];

export const INCIDENT_ORIGINS = ['AUTOMATIC', 'MANUAL'] as const;
export type IncidentOrigin = (typeof INCIDENT_ORIGINS)[number];

export const INCIDENT_STATUSES = ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const incidentReportSchema = z.object({
  /** Created by the device, so a report that is sent twice is stored once. */
  id: z.uuid(),
  type: z.enum(INCIDENT_TYPES),
  origin: z.enum(INCIDENT_ORIGINS),
  position: geoPointSchema,
  /** Peak acceleration in g, for accidents detected by the motion sensor. */
  impactG: z.number().min(0).max(200).nullable().default(null),
  occurredAt: timestampSchema,
});
export type IncidentReport = z.infer<typeof incidentReportSchema>;

export const incidentStatusUpdateSchema = z.object({
  status: z.enum(INCIDENT_STATUSES),
});
export type IncidentStatusUpdate = z.infer<typeof incidentStatusUpdateSchema>;

export interface Incident extends IncidentReport {
  vehicleId: string;
  status: IncidentStatus;
}
