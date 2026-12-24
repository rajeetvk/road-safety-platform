'use client';

import { useState } from 'react';

interface Props {
  vehicleId: string;
  url: string | null;
}

/** Live camera view. The boxes are drawn by the AI service in the vehicle. */
export function LiveVideo({ vehicleId, url }: Props) {
  const [hasFailed, setHasFailed] = useState(false);

  if (!url) return <Placeholder text={`${vehicleId} has no camera.`} />;
  if (hasFailed) {
    return (
      <Placeholder text="The camera is not reachable.">
        <button
          type="button"
          onClick={() => setHasFailed(false)}
          className="rounded border border-line px-2 py-1 text-xs hover:bg-raised"
        >
          Try again
        </button>
      </Placeholder>
    );
  }
  return (
    // An endless MJPEG stream, which the Next.js image optimizer cannot handle.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={`Live camera of ${vehicleId}`}
      onError={() => setHasFailed(true)}
      className="aspect-video w-full rounded-md bg-black object-contain"
    />
  );
}

function Placeholder({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-md bg-raised text-center text-xs text-muted">
      <p>{text}</p>
      {children}
    </div>
  );
}
