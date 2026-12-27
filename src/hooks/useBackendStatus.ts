import { useEffect, useState } from 'react';

export interface BackendStatus {
  loading: boolean;
  connected: boolean;
  mode: 'live' | 'preview';
  message: string;
}

const DEFAULT_PREVIEW_STATUS: BackendStatus = {
  loading: false,
  connected: false,
  mode: 'preview',
  message:
    'Preview mode: AI generation backend is not yet connected. No simulated results are shown.',
};

export function useBackendStatus(): BackendStatus {
  const [status, setStatus] = useState<BackendStatus>({
    ...DEFAULT_PREVIEW_STATUS,
    loading: true,
  });

  useEffect(() => {
    let active = true;
    fetch('/api/tools/status')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Status check unavailable');
        }
        return (await res.json()) as {
          connected: boolean;
          mode: 'live' | 'preview';
          message: string;
        };
      })
      .then((data) => {
        if (!active) return;
        setStatus({
          loading: false,
          connected: Boolean(data.connected),
          mode: data.mode === 'live' && data.connected ? 'live' : 'preview',
          message: data.message || DEFAULT_PREVIEW_STATUS.message,
        });
      })
      .catch(() => {
        if (!active) return;
        setStatus(DEFAULT_PREVIEW_STATUS);
      });

    return () => {
      active = false;
    };
  }, []);

  return status;
}
