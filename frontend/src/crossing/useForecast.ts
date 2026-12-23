import { useCallback, useEffect, useState } from 'react';
import type { ForecastResponse } from './types';

const REFRESH = 60_000;
/** Größere Abweichungen sind keine falsch gehende Uhr, sondern eine alte Antwort aus dem Cache */
const MAX_SKEW = 600;

export interface LoadedForecast {
  forecast: ForecastResponse | null;
  /** Letzter Abruf gescheitert und noch nie etwas geladen */
  failed: boolean;
  /** Uhr des Servers minus Uhr des Geräts, in Sekunden */
  skew: number;
}

/** Lädt die Prognose, dann jede Minute und bei jeder Rückkehr auf die Seite. Ein Fehler lässt den alten Stand stehen. */
export function useForecast(): LoadedForecast {
  const [loaded, setLoaded] = useState<LoadedForecast>({ forecast: null, failed: false, skew: 0 });

  const load = useCallback(async (signal: AbortSignal) => {
    try {
      const response = await fetch('/api/forecast', { signal, headers: { Accept: 'application/json' } });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const forecast = (await response.json()) as ForecastResponse;
      // Ohne Netz antwortet der Service Worker mit dem letzten Stand und kennzeichnet ihn (public/sw.js). Dessen
      // Uhrzeit ist alt; navigator.onLine allein merkt das bei schwachem Empfang nicht
      const cached = response.headers.has('X-Singoldstau-Cached');
      setLoaded((previous) => {
        if (cached || !navigator.onLine || forecast.now === previous.forecast?.now) {
          return { ...previous, forecast, failed: false };
        }
        const skew = forecast.now - Date.now() / 1000;
        return { forecast, failed: false, skew: Math.abs(skew) < MAX_SKEW ? skew : 0 };
      });
    } catch {
      if (!signal.aborted) {
        setLoaded((previous) => ({ ...previous, failed: previous.forecast === null }));
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => {
      if (!document.hidden) {
        void load(controller.signal);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, REFRESH);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [load]);

  return loaded;
}
