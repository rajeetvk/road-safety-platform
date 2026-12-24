import { z } from 'zod';

export const USER_ROLES = ['OPERATOR', 'DRIVER'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const tokenRequestSchema = z.object({
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});
export type TokenRequest = z.infer<typeof tokenRequestSchema>;

export interface SessionUser {
  username: string;
  role: UserRole;
  /** Set for drivers only: the vehicle they are allowed to report for. */
  vehicleId: string | null;
}

export interface TokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
  user: SessionUser;
}
