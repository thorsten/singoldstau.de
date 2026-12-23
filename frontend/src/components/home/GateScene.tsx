import type { Gate } from '../../crossing/state';
import type { Closure } from '../../crossing/types';

/** So lange (Sekunden) fährt der Zug durchs Bild */
const PASSING = 28;
const CARS = [0, 164, 328];
const WINDOWS = [14, 50, 86, 122];

/** Verschiebung des Zugs, wenn einer laut Prognose gerade über den Übergang fährt, sonst null */
export function trainOffset(state: Gate | 'unknown', closure: Closure | null, t: number): { key: number; x: number } | null {
  const train = state === 'down' ? closure?.trains.find((candidate) => Math.abs(candidate.crossesAt - t) < PASSING / 2) : undefined;
  if (!train) {
    return null;
  }
  const x = -1100 + ((t - train.crossesAt + PASSING / 2) / PASSING) * 2400;
  // Nach Augsburg von links nach rechts, nach Buchloe umgekehrt
  return { key: train.crossesAt, x: Math.round(train.direction === 'augsburg' ? x : 200 - x) };
}

const STRIPES = 'M262 158h16l-6 10h-16zM296 158h16l-6 10h-16zM330 158h16l-6 10h-16z';

/** Der Übergang: Bäume, Rotlicht und Zug folgen der Prognose. Nur Bild, der Text steht darüber. */
export function GateScene({ state, closure, t }: { state: Gate | 'unknown'; closure: Closure | null; t: number }) {
  const train = trainOffset(state, closure, t);
  return (
    <svg className="scene" data-state={state} viewBox="0 0 720 210" aria-hidden="true">
      <rect className="ground" x="-2000" y="150" width="4720" height="60" />
      <path className="road" d="M310 210 346 128h28l36 82z" />
      <path className="mark" d="M360 206v-14M360 182v-10M360 163v-7" />
      <path className="rails" d="M-2000 138h4720M-2000 146h4720" />
      {train && (
        <g key={train.key} className="train" data-testid="train" style={{ transform: `translateX(${train.x}px)` }}>
          {CARS.map((x) => (
            <g key={x}>
              <rect className="body" x={x} y="92" width="160" height="46" rx="8" />
              <rect className="stripe" x={x} y="124" width="160" height="6" />
              {WINDOWS.map((offset) => (
                <rect key={offset} className="window" x={x + offset} y="101" width="26" height="15" rx="3" />
              ))}
            </g>
          ))}
        </g>
      )}
      <g className="post">
        <rect x="226" y="104" width="22" height="78" rx="4" />
        <rect x="472" y="104" width="22" height="78" rx="4" />
      </g>
      <g className="lamp">
        <rect x="222" y="56" width="30" height="44" rx="8" />
        <circle cx="237" cy="78" r="9" />
        <rect x="468" y="56" width="30" height="44" rx="8" />
        <circle cx="483" cy="78" r="9" />
      </g>
      <g className="boom left">
        <rect x="232" y="158" width="126" height="10" rx="4" />
        <path d={STRIPES} />
      </g>
      <g className="boom right">
        <rect x="362" y="158" width="126" height="10" rx="4" />
        <path d={STRIPES} transform="translate(112 0)" />
      </g>
    </svg>
  );
}
