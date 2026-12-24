import type { Hazard, HazardSide } from '@road-safety/contracts';
import { Text, View } from 'react-native';

const SIDE_TEXT: Record<HazardSide, string> = {
  LEFT: '◀  LEFT SIDE',
  RIGHT: 'RIGHT SIDE  ▶',
  FRONT: '▲  AHEAD',
};

/** Fixed height, so the buttons below do not move when a warning appears. */
const BANNER_CLASS = 'h-28 items-center justify-center rounded-xl';

interface Props {
  hazard: Hazard | null;
  isConnected: boolean;
}

/** Large collision warning that can be read at a glance. */
export function HazardBanner({ hazard, isConnected }: Props) {
  if (!hazard) {
    return (
      <View className={`${BANNER_CLASS} bg-surface`}>
        <Text className="text-base text-muted">
          {isConnected ? 'No danger nearby' : 'No connection: warnings cannot be shown'}
        </Text>
      </View>
    );
  }
  const isCritical = hazard.severity === 'CRITICAL';
  const textColor = isCritical ? 'text-white' : 'text-page';
  return (
    <View
      accessibilityRole="alert"
      className={`${BANNER_CLASS} ${isCritical ? 'bg-critical' : 'bg-warning'}`}
    >
      <Text className={`text-2xl font-bold ${textColor}`}>{SIDE_TEXT[hazard.side]}</Text>
      <Text className={`text-base ${textColor}`}>
        {hazard.objectLabel ?? 'Object'} at {hazard.distanceM.toFixed(1)} m
      </Text>
    </View>
  );
}
