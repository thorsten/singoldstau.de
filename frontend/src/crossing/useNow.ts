import { useEffect, useState } from 'react';

/** Uhr des Geräts in Unix-Sekunden, tickt jede Sekunde */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now() / 1000), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
