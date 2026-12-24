import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { type SessionUser, USER_ROLES } from '@road-safety/contracts';
import { z } from 'zod';
import type { Env } from '../../config/env.js';

const claimsSchema = z.object({
  sub: z.string(),
  role: z.enum(USER_ROLES),
  vehicleId: z.string().nullable(),
});

/** Issues and checks JWTs. An external OAuth 2.0 provider would replace this. */
@Injectable()
export class TokenService {
  readonly ttlSeconds: number;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService<Env, true>,
  ) {
    this.ttlSeconds = config.get('JWT_TTL_SECONDS', { infer: true });
  }

  issue({ username, role, vehicleId }: SessionUser): Promise<string> {
    return this.jwt.signAsync(
      { sub: username, role, vehicleId },
      { expiresIn: this.ttlSeconds, algorithm: 'HS256' },
    );
  }

  /** Returns the user behind a token, or null when it is invalid or expired. */
  async verify(token: string): Promise<SessionUser | null> {
    try {
      const claims = claimsSchema.parse(
        await this.jwt.verifyAsync<object>(token, { algorithms: ['HS256'] }),
      );
      return { username: claims.sub, role: claims.role, vehicleId: claims.vehicleId };
    } catch {
      return null;
    }
  }
}
