import { verdict } from '../../crossing/texts';
import type { Closure } from '../../crossing/types';

const STORAGE_KEY = 'singoldstau-minuten';

export function readMinutes(): number {
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY) ?? 5);
    return Number.isInteger(value) && value >= 0 && value < 60 ? value : 5;
  } catch {
    return 5;
  }
}

function storeMinutes(value: number): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(value));
  } catch {
    // Speicher nicht verfügbar: Die Wahl gilt nur für diesen Besuch
  }
}

/** „Ich bin in x min an der Schranke“ */
export function Planner({ closures, t, value, onChange }: { closures: Closure[]; t: number; value: number; onChange: (value: number) => void }) {
  return (
    <div className="mt-6">
      <label htmlFor="minuten" className="text-lg font-bold">
        Ich bin in {value} min an der Schranke
      </label>
      <input
        id="minuten"
        type="range"
        min={0}
        max={59}
        value={value}
        aria-valuetext={`${value} Minuten`}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber;
          storeMinutes(next);
          onChange(next);
        }}
        className="my-1 block h-11 w-full accent-link"
      />
      <p aria-live="polite" className="min-h-25 text-lg sm:min-h-14">
        {verdict(closures, t + value * 60)}
      </p>
    </div>
  );
}
