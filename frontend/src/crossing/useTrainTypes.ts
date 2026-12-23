import { useEffect, useState } from 'react';
import type { TrainTypesResponse } from './types';

export interface LoadedTrainTypes {
  trainTypes: TrainTypesResponse | null;
  failed: boolean;
}

/** Lädt einmal den Vergleich der Zugarten für /methodik */
export function useTrainTypes(): LoadedTrainTypes {
  const [loaded, setLoaded] = useState<LoadedTrainTypes>({ trainTypes: null, failed: false });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/train-types', { signal: controller.signal, headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        setLoaded({ trainTypes: (await response.json()) as TrainTypesResponse, failed: false });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ trainTypes: null, failed: true });
        }
      });
    return () => controller.abort();
  }, []);

  return loaded;
}
