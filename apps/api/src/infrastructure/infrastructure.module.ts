import { Global, Module } from '@nestjs/common';
import { RedisService } from './cache/redis.service.js';
import { DatabaseService } from './database/database.service.js';

/** Connections shared by every feature module. */
@Global()
@Module({
  providers: [DatabaseService, RedisService],
  exports: [DatabaseService, RedisService],
})
export class InfrastructureModule {}
