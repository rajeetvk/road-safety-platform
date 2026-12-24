import type { IncidentType } from '@road-safety/contracts';
import { Pressable, Text, View } from 'react-native';

interface Props {
  isEnabled: boolean;
  onReport: (type: IncidentType) => void;
}

/** Holding instead of tapping prevents reports by accident. */
export function ReportButtons({ isEnabled, onReport }: Props) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-semibold text-muted">
        {isEnabled ? 'Report (press and hold)' : 'Start a trip to report an incident'}
      </Text>
      <View className="flex-row gap-3">
        <ReportButton
          label="⚠ Accident"
          isEnabled={isEnabled}
          onHold={() => onReport('ACCIDENT')}
        />
        <ReportButton label="🔥 Fire" isEnabled={isEnabled} onHold={() => onReport('FIRE')} />
      </View>
    </View>
  );
}

interface ButtonProps {
  label: string;
  isEnabled: boolean;
  onHold: () => void;
}

function ReportButton({ label, isEnabled, onHold }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Press and hold to report"
      disabled={!isEnabled}
      delayLongPress={800}
      onLongPress={onHold}
      className="flex-1 items-center rounded-xl bg-raised py-5 active:bg-critical disabled:opacity-40"
    >
      <Text className="text-base font-semibold text-ink">{label}</Text>
    </Pressable>
  );
}
