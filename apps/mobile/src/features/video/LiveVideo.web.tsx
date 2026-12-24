import { useState } from 'react';
import { Text } from 'react-native';
import { VIDEO_URL } from '../../config';

/** Browsers play the MJPEG stream directly. */
export function LiveVideo() {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) return <Text className="text-sm text-muted">The camera is not reachable.</Text>;
  return (
    <img
      src={VIDEO_URL}
      alt="Live camera"
      onError={() => setHasFailed(true)}
      style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'contain', background: '#000' }}
    />
  );
}
