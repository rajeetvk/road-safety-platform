const TOPIC_ROOT = 'vehicles';

/** Topics a device publishes to. */
export const mqttTopics = {
  telemetry: (vehicleId: string) => `${TOPIC_ROOT}/${vehicleId}/telemetry`,
  hazards: (vehicleId: string) => `${TOPIC_ROOT}/${vehicleId}/hazards`,
  incidents: (vehicleId: string) => `${TOPIC_ROOT}/${vehicleId}/incidents`,
};

/** Wildcard patterns the backend subscribes to ("+" matches any vehicle). */
export const MQTT_PATTERNS = {
  telemetry: 'vehicles/+/telemetry',
  hazards: 'vehicles/+/hazards',
  incidents: 'vehicles/+/incidents',
} as const;

export function vehicleIdFromTopic(topic: string): string | null {
  const [root, vehicleId, channel, ...rest] = topic.split('/');
  return root === TOPIC_ROOT && vehicleId && channel && rest.length === 0 ? vehicleId : null;
}
