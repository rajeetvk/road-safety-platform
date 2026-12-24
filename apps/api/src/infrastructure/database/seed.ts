/** Command line entry point for "npm run db:seed". */
import { seedDemoData } from './demo-data.js';

const { NODE_ENV, DATABASE_URL, DEMO_USER_PASSWORD } = process.env;

if (NODE_ENV === 'production') {
  throw new Error('Demo data must not be loaded in production');
}
if (!DATABASE_URL || !DEMO_USER_PASSWORD) {
  throw new Error('Set DATABASE_URL and DEMO_USER_PASSWORD, for example in .env');
}
await seedDemoData(DATABASE_URL, DEMO_USER_PASSWORD);
console.log('Demo vehicles and users are ready');
