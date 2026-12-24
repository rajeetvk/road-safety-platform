import type { IncidentType, NearbyAlert } from '@road-safety/contracts';
import { Text, View } from 'react-native';

const TITLES: Record<IncidentType, string> = {
  ACCIDENT: '⚠ Accident nearby',
  FIRE: '🔥 Fire nearby',
};

interface Props {
  alerts: NearbyAlert[];
  isConnected: boolean;
}

/** Accidents and fires within 1 km of this vehicle. */
export function NearbyAlerts({ alerts, isConnected }: Props) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-muted">Alerts within 1 km</Text>
      {!isConnected && (
        <Text className="text-sm text-muted">No connection: new alerts cannot be shown.</Text>
      )}
      {isConnected && alerts.length === 0 && (
        <Text className="text-sm text-muted">Nothing reported nearby.</Text>
      )}
      {alerts.map(({ incident, distanceM }) => (
        <View key={incident.id} className="rounded-xl border-l-4 border-critical bg-surface p-4">
          <Text className="text-base font-semibold text-ink">{TITLES[incident.type]}</Text>
          <Text className="text-sm text-muted">
            {Math.round(distanceM)} m away. Slow down and keep clear.
          </Text>
          <Text className="text-xs text-muted">
            Reported at {new Date(incident.occurredAt).toLocaleTimeString()}
          </Text>
        </View>
      ))}
    </View>
  );
}
