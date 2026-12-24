import { Injectable } from '@nestjs/common';
import type { SessionUser } from '@road-safety/contracts';
import { DatabaseService } from '../../infrastructure/database/database.service.js';

export interface UserRecord extends SessionUser {
  passwordHash: string;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByUsername(username: string): Promise<UserRecord | null> {
    const [user] = await this.db.query<UserRecord>(
      `SELECT username, role, vehicle_id AS "vehicleId", password_hash AS "passwordHash"
       FROM users WHERE username = $1`,
      [username],
    );
    return user ?? null;
  }
}
