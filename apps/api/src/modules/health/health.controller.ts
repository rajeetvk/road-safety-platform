import { Controller, Get, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '../../infrastructure/database/database.service.js';
import { Public } from '../auth/access/auth.decorators.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly db: DatabaseService) {}

  /**
   * Used by Docker and load balancers to decide whether to send traffic.
   * Redis is not checked, because the API keeps working without it.
   */
  @Public()
  @Get()
  async check(): Promise<{ status: 'ok' }> {
    try {
      await this.db.query('SELECT 1');
      return { status: 'ok' };
    } catch (error) {
      this.logger.error(error);
      throw new ServiceUnavailableException();
    }
  }
}
