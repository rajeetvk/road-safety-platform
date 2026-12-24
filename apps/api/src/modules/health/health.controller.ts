import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { RedisService } from '../../infrastructure/cache/redis.service.js';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { Public } from '../auth/access/auth.decorators.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
  ) {}

  /** Used by Docker and load balancers to decide whether to send traffic. */
  @Public()
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    try {
      await Promise.all([this.db.query('SELECT 1'), this.redis.client.ping()]);
      return { status: 'ok' };
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException();
    }
  }
}
