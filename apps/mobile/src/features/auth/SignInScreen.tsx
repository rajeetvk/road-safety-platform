import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { signIn } from '../../lib/api-client';
import type { DriverSession } from '../../lib/driver-session';
import { errorMessage } from '../../lib/error-message';

interface Props {
  onSignedIn: (session: DriverSession) => void;
}

const INPUT_CLASS = 'rounded-lg bg-raised px-4 py-3 text-base text-ink';

export function SignInScreen({ onSignedIn }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setIsBusy(true);
    setError(null);
    try {
      const { accessToken, user } = await signIn({ username, password });
      if (!user.vehicleId) throw new Error('This app is for drivers only.');
      onSignedIn({ token: accessToken, username: user.username, vehicleId: user.vehicleId });
    } catch (reason) {
      setError(errorMessage(reason));
      setIsBusy(false);
    }
  };

  return (
    <View className="flex-1 justify-center gap-4 p-6">
      <Text className="text-2xl font-semibold text-ink">Road Safety Driver</Text>
      <TextInput
        className={INPUT_CLASS}
        placeholder="Username"
        placeholderTextColor="#9c9c9c"
        accessibilityLabel="Username"
        autoCapitalize="none"
        autoCorrect={false}
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        className={INPUT_CLASS}
        placeholder="Password"
        placeholderTextColor="#9c9c9c"
        accessibilityLabel="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        onSubmitEditing={() => void submit()}
      />
      {error && (
        <Text accessibilityRole="alert" className="text-sm text-ink">
          ⚠ {error}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={isBusy}
        onPress={() => void submit()}
        className="items-center rounded-lg bg-accent py-3 disabled:opacity-60"
      >
        <Text className="text-base font-semibold text-page">
          {isBusy ? 'Signing in…' : 'Sign in'}
        </Text>
      </Pressable>
    </View>
  );
}
