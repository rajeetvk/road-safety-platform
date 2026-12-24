import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { DriverSession } from '../../lib/driver-session';
import { NearbyAlerts } from '../alerts/NearbyAlerts';
import { ReportButtons } from '../incidents/ReportButtons';
import { useIncidentReport } from '../incidents/use-incident-report';
import { HazardBanner } from '../safety/HazardBanner';
import { useCrashDetection } from '../safety/use-crash-detection';
import { useDriverEvents } from '../safety/use-driver-events';
import { LiveVideo } from '../video/LiveVideo';
import { useLocationTracking } from './use-location-tracking';
import { useScreenOn } from './use-screen-on';

interface Props {
  session: DriverSession;
  onSignOut: () => void;
}

/** Never says that the position is shared when it is not. */
function tripStatus(isRunning: boolean, hasPosition: boolean, problem: string | null): string {
  if (!isRunning) return 'Trip not started';
  if (problem) return 'Your position is not being shared.';
  return hasPosition ? 'Trip running. Your position is shared.' : 'Waiting for GPS…';
}

/** The driver's main screen: connects the sensors, warnings and reports. */
export function TripScreen({ session, onSignOut }: Props) {
  const [isTripRunning, setIsTripRunning] = useState(false);
  const [isVideoVisible, setIsVideoVisible] = useState(false);

  const { isConnected, hazard, alerts } = useDriverEvents(session.token, onSignOut);
  const { latest, problem } = useLocationTracking(session, isTripRunning);
  const { status, report } = useIncidentReport(session);
  useScreenOn(isTripRunning);

  useCrashDetection(isTripRunning, latest?.speedKmh ?? 0, (impactG) => {
    if (!latest) return;
    void report({ type: 'ACCIDENT', origin: 'AUTOMATIC', impactG }, latest.position);
  });

  return (
    <ScrollView contentContainerClassName="gap-5 p-5">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-xl font-semibold text-ink">{session.vehicleId}</Text>
          <Text className="text-sm text-muted">
            <Text className={isConnected ? 'text-good' : 'text-critical'}>●</Text>{' '}
            {isConnected ? 'Connected' : 'Connecting…'}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onSignOut} className="p-2">
          <Text className="text-sm text-muted">Sign out</Text>
        </Pressable>
      </View>

      <HazardBanner hazard={hazard} isConnected={isConnected} />

      <View className="gap-3 rounded-xl bg-surface p-4">
        <Text className="text-sm text-muted">
          {tripStatus(isTripRunning, latest !== null, problem)}
        </Text>
        <Text className="text-4xl font-semibold text-ink">
          {latest ? Math.round(latest.speedKmh) : '–'}
          <Text className="text-base text-muted"> km/h</Text>
        </Text>
        {problem && <Text className="text-sm text-ink">⚠ {problem}</Text>}
        <Pressable
          accessibilityRole="button"
          onPress={() => setIsTripRunning((running) => !running)}
          className={`items-center rounded-lg py-3 ${isTripRunning ? 'bg-raised' : 'bg-accent'}`}
        >
          <Text className={`text-base font-semibold ${isTripRunning ? 'text-ink' : 'text-page'}`}>
            {isTripRunning ? 'End trip' : 'Start trip'}
          </Text>
        </Pressable>
      </View>

      <ReportButtons
        isEnabled={latest !== null}
        isTripRunning={isTripRunning}
        onReport={(type) => {
          if (latest) void report({ type, origin: 'MANUAL', impactG: null }, latest.position);
        }}
      />
      {status && (
        <Text accessibilityRole="alert" className="text-sm text-ink">
          {status}
        </Text>
      )}

      {/* Below the report buttons, so a long list never pushes them off the screen. */}
      <NearbyAlerts alerts={alerts} isConnected={isConnected} />

      <View className="gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={() => setIsVideoVisible((visible) => !visible)}
        >
          <Text className="text-sm font-semibold text-accent">
            {isVideoVisible ? 'Hide camera' : 'Show camera'}
          </Text>
        </Pressable>
        {isVideoVisible && <LiveVideo />}
      </View>
    </ScrollView>
  );
}
