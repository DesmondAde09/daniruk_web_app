import { useEffect, useRef, useState } from 'react';
import { getAuthToken } from '@/lib/session';

interface ProtectedImageProps {
  src: string;
  alt: string;
  onRefresh?: () => void;
}

export function ProtectedImage({ src, alt, onRefresh }: ProtectedImageProps) {
  const [loaded, setLoaded] = useState<{ source: string; url: string } | null>(null);
  const [failure, setFailure] = useState<{ source: string; attempt: number; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const objectUrl = loaded?.source === src ? loaded.url : null;
  const error = failure?.source === src && failure.attempt === attempt ? failure.message : null;
  const refreshRef = useRef(onRefresh);
  const refreshRequested = useRef(false);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let ownedUrl: string | null = null;
    refreshRequested.current = false;

    async function loadImage() {
      try {
        const token = getAuthToken();
        if (!token) throw new Error('Your session has expired. Sign in again to view this image.');
        const response = await fetch(src, {
          signal: controller.signal,
          headers: { Accept: 'image/*', Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error(`Image request failed (${response.status}).`);
        ownedUrl = URL.createObjectURL(await response.blob());
        if (active) setLoaded({ source: src, url: ownedUrl });
        else URL.revokeObjectURL(ownedUrl);
      } catch (cause) {
        if (!active || (cause instanceof Error && cause.name === 'AbortError')) return;
        setFailure({
          source: src,
          attempt,
          message: cause instanceof Error ? cause.message : 'The image could not be loaded.',
        });
        if (!refreshRequested.current && refreshRef.current) {
          refreshRequested.current = true;
          refreshRef.current();
        }
      }
    }

    void loadImage();
    return () => {
      active = false;
      controller.abort();
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [src, attempt]);

  if (objectUrl) return <img src={objectUrl} alt={alt} />;
  return (
    <div className="protected-image-state" role={error ? 'alert' : 'status'}>
      <span>{error ?? `Loading ${alt.toLowerCase()}…`}</span>
      {error && <button type="button" onClick={() => setAttempt((current) => current + 1)}>Try again</button>}
    </div>
  );
}
