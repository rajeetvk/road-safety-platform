import { z } from 'zod';

export const vehicleIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,32}$/, 'Use 1-32 letters, digits, "-" or "_"');

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});
export type GeoPoint = z.infer<typeof geoPointSchema>;

/** ISO 8601 date-time in UTC, for example 2026-01-31T10:15:00.000Z. */
export const timestampSchema = z.iso.datetime();
