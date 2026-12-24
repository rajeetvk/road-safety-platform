import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { TokenRequest, TokenResponse } from '@road-safety/contracts';
import { hashPassword, verifyPassword } from './password-hash.js';
import { TokenService } from './token.service.js';
import { UsersRepository } from './users.repository.js';

@Injectable()
export class AuthService {
  /** Checked for unknown users, so response time does not reveal who exists. */
  private readonly placeholderHash = hashPassword('placeholder');

  constructor(
    private readonly users: UsersRepository,
    private readonly tokens: TokenService,
  ) {}

  async signIn({ username, password }: TokenRequest): Promise<TokenResponse> {
    const record = await this.users.findByUsername(username);
    const hash = record?.passwordHash ?? (await this.placeholderHash);
    const passwordMatches = await verifyPassword(password, hash);
    if (!record || !passwordMatches) {
      throw new UnauthorizedException('Wrong username or password');
    }

    const user = { username: record.username, role: record.role, vehicleId: record.vehicleId };
    return {
      accessToken: await this.tokens.issue(user),
      tokenType: 'Bearer',
      expiresInSeconds: this.tokens.ttlSeconds,
      user,
    };
  }
}
