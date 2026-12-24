/** Drives three virtual trucks through New Delhi and plays the demo scenario. */
import { connect } from 'mqtt';
import { CONNAUGHT_PLACE_LOOP, INDIA_GATE_LOOP, LODHI_ROAD_LOOP } from './routes.js';
import { DEMO_SCENARIO, type Fleet, KEY_ACTIONS, type ScenarioStep } from './scenario.js';
import { type Publish, VirtualVehicle } from './virtual-vehicle.js';

const TICK_MS = 1_000;
const SPEED_KMH = 45;

const { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD } = process.env;
if (!MQTT_URL) throw new Error('MQTT_URL is not set. Copy .env.example to .env first.');

const client = connect(MQTT_URL, { username: MQTT_USERNAME, password: MQTT_PASSWORD });
client.on('error', ({ message }) =>
  // A refused connection has no message of its own.
  console.error(`MQTT: ${message || 'broker not reachable. Start it with: npm run infra:up'}`),
);

const publish: Publish = (topic, payload, qos) => {
  // Old positions are useless after a reconnect, so only queue important messages.
  if (qos === 0 && !client.connected) return;
  client.publish(topic, JSON.stringify(payload), { qos });
};

// The starting points put TRK-101 within 1 km of the crash of TRK-102, and let
// TRK-103 drive into that area about 20 seconds later.
const fleet: Fleet = {
  truck101: new VirtualVehicle(
    { id: 'TRK-101', route: CONNAUGHT_PLACE_LOOP, startM: 3_000, speedKmh: SPEED_KMH },
    publish,
  ),
  truck102: new VirtualVehicle(
    { id: 'TRK-102', route: INDIA_GATE_LOOP, startM: 1_000, speedKmh: SPEED_KMH },
    publish,
  ),
  truck103: new VirtualVehicle(
    { id: 'TRK-103', route: LODHI_ROAD_LOOP, startM: 5_500, speedKmh: SPEED_KMH },
    publish,
  ),
};

const startedAtMs = Date.now();
const pendingSteps = [...DEMO_SCENARIO];

function runStep({ description, run }: Pick<ScenarioStep, 'description' | 'run'>): void {
  const second = Math.round((Date.now() - startedAtMs) / 1_000);
  console.log(`[${second}s] ${description}`);
  run(fleet, Date.now());
}

const timer = setInterval(() => {
  const nowMs = Date.now();
  while (pendingSteps[0] && nowMs - startedAtMs >= pendingSteps[0].atSecond * 1_000) {
    const step = pendingSteps.shift();
    if (step) runStep(step);
  }
  for (const vehicle of Object.values(fleet) as VirtualVehicle[]) {
    vehicle.tick(nowMs, TICK_MS);
  }
}, TICK_MS);

function stop(): void {
  clearInterval(timer);
  client.end(false, {}, () => process.exit(0));
}

function listenForKeys(): void {
  if (!process.stdin.isTTY) return;
  process.stdin.setRawMode(true).setEncoding('utf8').resume();
  process.stdin.on('data', (key) => {
    const pressed = key.toString();
    if (pressed === 'q' || pressed === '\u0003') {
      stop();
      return;
    }
    const action = KEY_ACTIONS[pressed];
    if (action) runStep(action);
  });
  const help = Object.entries(KEY_ACTIONS).map(
    ([key, { description }]) => `  ${key}  ${description}`,
  );
  console.log(['Press a key to trigger an event:', ...help, '  q  Quit'].join('\n'));
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
listenForKeys();
console.log(`Simulating ${Object.keys(fleet).length} trucks. The scenario takes 90 seconds.`);
