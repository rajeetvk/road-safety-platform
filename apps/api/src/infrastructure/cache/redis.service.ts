import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import { errorText } from '../../common/error-text.js';
import type { Env } from '../../config/env.js';

@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name);
  readonly client: Redis;

  constructor(config: ConfigService<Env, true>) {
    this.client = new Redis(config.get('REDIS_URL', { infer: true }), {
      // Fail at once instead of making requests wait for Redis to come back.
      enableOfflineQueue: false,
      commandTimeout: 1_000,
    });
    this.client.on('error', (error) => this.logger.error(errorText(error)));
  }

  onApplicationShutdown(): void {
    this.client.disconnect();
  }
}
