import './global.css';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SignInScreen } from './src/features/auth/SignInScreen';
import { TripScreen } from './src/features/trip/TripScreen';
import type { DriverSession } from './src/lib/driver-session';

export default function App() {
  const [session, setSession] = useState<DriverSession | null>(null);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#0f0f0f' }}>
        <StatusBar style="light" />
        {session ? (
          <TripScreen session={session} onSignOut={() => setSession(null)} />
        ) : (
          <SignInScreen onSignedIn={setSession} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
