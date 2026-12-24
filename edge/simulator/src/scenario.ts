import type { VirtualVehicle } from './virtual-vehicle.js';

export interface Fleet {
  truck101: VirtualVehicle;
  truck102: VirtualVehicle;
  truck103: VirtualVehicle;
}

export interface ScenarioStep {
  atSecond: number;
  description: string;
  run: (fleet: Fleet, nowMs: number) => void;
}

/** The story that plays automatically after the simulator starts. */
export const DEMO_SCENARIO: ScenarioStep[] = [
  {
    atSecond: 10,
    description: 'An object comes close to the left side of TRK-101',
    run: ({ truck101 }) => truck101.setObjectBeside('LEFT', 0.8),
  },
  {
    atSecond: 14,
    description: 'It is now dangerously close',
    run: ({ truck101 }) => truck101.setObjectBeside('LEFT', 0.4),
  },
  {
    atSecond: 18,
    description: 'The left side is clear again',
    run: ({ truck101 }) => truck101.clearSides(),
  },
  {
    atSecond: 25,
    description: 'An object comes close to the right side of TRK-101',
    run: ({ truck101 }) => truck101.setObjectBeside('RIGHT', 0.7),
  },
  {
    atSecond: 29,
    description: 'The right side is clear again',
    run: ({ truck101 }) => truck101.clearSides(),
  },
  {
    atSecond: 40,
    description: 'TRK-102 crashes. TRK-101 is within 1 km, TRK-103 gets there later',
    run: ({ truck102 }) => truck102.crash(),
  },
  {
    atSecond: 90,
    description: 'The driver of TRK-103 reports a fire',
    run: ({ truck103 }, nowMs) => truck103.reportFire(nowMs),
  },
];

/** Keys a presenter can press to trigger an event at any time. */
export const KEY_ACTIONS: Record<string, Omit<ScenarioStep, 'atSecond'>> = {
  l: {
    description: 'Object close to the left of TRK-101',
    run: ({ truck101 }) => truck101.setObjectBeside('LEFT', 0.4),
  },
  r: {
    description: 'Object close to the right of TRK-101',
    run: ({ truck101 }) => truck101.setObjectBeside('RIGHT', 0.4),
  },
  c: { description: 'Both sides of TRK-101 clear', run: ({ truck101 }) => truck101.clearSides() },
  a: { description: 'TRK-102 crashes', run: ({ truck102 }) => truck102.crash() },
  f: {
    description: 'TRK-103 reports a fire',
    run: ({ truck103 }, nowMs) => truck103.reportFire(nowMs),
  },
};
