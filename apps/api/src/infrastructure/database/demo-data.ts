import { Client } from 'pg';
import { hashPassword } from '../../modules/auth/password-hash.js';

const VEHICLES = [
  {
    id: 'TRK-101',
    name: 'Delivery Truck 101',
    plate: 'DEMO-101',
    videoUrl: 'http://localhost:8090/stream.mjpg',
  },
  { id: 'TRK-102', name: 'Delivery Truck 102', plate: 'DEMO-102', videoUrl: null },
  { id: 'TRK-103', name: 'Delivery Truck 103', plate: 'DEMO-103', videoUrl: null },
  { id: 'PHONE-1', name: 'Driver Phone 1', plate: 'DEMO-P1', videoUrl: null },
];

const USERS = [
  { username: 'operator', role: 'OPERATOR', vehicleId: null },
  { username: 'driver101', role: 'DRIVER', vehicleId: 'TRK-101' },
  { username: 'phone1', role: 'DRIVER', vehicleId: 'PHONE-1' },
];

/** Creates the demo vehicles and users. Safe to run more than once. */
export async function seedDemoData(databaseUrl: string, demoPassword: string): Promise<void> {
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    for (const { id, name, plate, videoUrl } of VEHICLES) {
      await client.query(
        `INSERT INTO vehicles (id, name, plate_number, video_url) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET name = excluded.name, video_url = excluded.video_url`,
        [id, name, plate, videoUrl],
      );
    }
    for (const { username, role, vehicleId } of USERS) {
      await client.query(
        `INSERT INTO users (username, password_hash, role, vehicle_id) VALUES ($1, $2, $3, $4)
         ON CONFLICT (username) DO UPDATE SET password_hash = excluded.password_hash`,
        [username, await hashPassword(demoPassword), role, vehicleId],
      );
    }
  } finally {
    await client.end();
  }
}
