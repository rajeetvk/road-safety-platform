import { existsSync } from 'node:fs';
import { Redis } from 'ioredis';
import { runner } from 'node-pg-migrate';
import { Client } from 'pg';
import { seedDemoData } from '../src/infrastructure/database/demo-data.js';

const TEST_DATABASE = 'road_safety_e2e';
export const TEST_PASSWORD = 'e2e-only-password';

/** Creates empty test databases in PostgreSQL and Redis, so demo data is never touched. */
export default async function setup(): Promise<void> {
  if (existsSync('../../.env')) process.loadEnvFile('../../.env');
  if (!process.env.DATABASE_URL || !process.env.REDIS_URL) {
    throw new Error('Copy .env.example to .env and run "npm run infra:up" first');
  }

  const admin = new Client({ connectionString: process.env.DATABASE_URL });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${TEST_DATABASE} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${TEST_DATABASE}`);
  await admin.end();

  const databaseUrl = new URL(process.env.DATABASE_URL);
  databaseUrl.pathname = `/${TEST_DATABASE}`;
  const redisUrl = new URL(process.env.REDIS_URL);
  redisUrl.pathname = '/1';
  process.env.DATABASE_URL = databaseUrl.href;
  process.env.REDIS_URL = redisUrl.href;

  const redis = new Redis(redisUrl.href);
  await redis.flushdb();
  redis.disconnect();

  await runner({
    databaseUrl: databaseUrl.href,
    dir: 'migrations',
    direction: 'up',
    migrationsTable: 'pgmigrations',
    log: () => undefined,
  });
  await seedDemoData(databaseUrl.href, TEST_PASSWORD);
}
