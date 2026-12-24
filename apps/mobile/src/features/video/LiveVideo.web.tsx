import { VIDEO_URL } from '../../config';

/** Browsers play the MJPEG stream directly. */
export function LiveVideo() {
  return (
    <img
      src={VIDEO_URL}
      alt="Live camera"
      style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'contain', background: '#000' }}
    />
  );
}
