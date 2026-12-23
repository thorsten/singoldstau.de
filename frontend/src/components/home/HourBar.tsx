import { downtime, segments, upcoming } from '../../crossing/state';
import type { Closure } from '../../crossing/types';
import { clock, minutes } from '../../lib/format';
import { worth } from '../../lib/quips';

export const HOUR = 3600;
const QUARTER = 900;

/** Viertelstunden zwischen „jetzt“ und dem Ende, ohne die, die am Rand anstoßen */
function ticks(t: number): Array<{ at: number; left: number }> {
  const first = Math.ceil(t / QUARTER) * QUARTER;
  return [0, 1, 2, 3, 4]
    .map((index) => first + index * QUARTER)
    .map((at) => ({ at, left: ((at - t) / HOUR) * 100 }))
    .filter(({ left }) => left > 13 && left < 95);
}

/** Die nächste Stunde als Schrankenbaum: rot heißt unten. pin: Minute, zu der man da sein will */
export function HourBar({ closures, t, pin }: { closures: Closure[]; t: number; pin: number }) {
  const end = t + HOUR;
  const coming = upcoming(closures, t, end);
  const down = downtime(closures, t, end);
  const label = coming.length === 0
    ? 'Voraussichtlich durchgehend oben'
    : `Voraussichtlich unten: ${coming.map(({ from, to }) => `${clock(from)} bis ${clock(to)}`).join(', ')}`;
  return (
    <>
      <p className="mt-1 min-h-12 text-muted">
        {coming.length === 0
          ? 'Voraussichtlich durchgehend oben. Ein Feiertag.'
          : `Voraussichtlich ${coming.length === 1 ? 'einmal' : `${coming.length}-mal`} unten, zusammen rund ${minutes(down)}. ${worth(down)}`}
      </p>
      <div className="relative mt-10">
        <div className="hour-bar" role="img" aria-label={label}>
          {segments(closures, t, end).map(({ kind, from, to }) => (
            <i key={from} className={kind} style={{ width: `${((to - from) / HOUR) * 100}%` }} />
          ))}
        </div>
        {/* Ohne Beschriftung sieht der Strich wie „jetzt“ aus; am Rand klappt das Schild nach innen */}
        <div className="hour-pin" style={{ left: `${(pin / 60) * 100}%` }} aria-hidden="true">
          <span className={pin < 8 ? 'start' : pin > 52 ? 'end' : ''}>{pin === 0 ? 'du, jetzt' : `du in ${pin} min`}</span>
        </div>
        <div className="relative mt-2 h-6 text-sm tabular-nums text-muted" aria-hidden="true">
          <span className="absolute left-0">jetzt</span>
          {ticks(t).map(({ at, left }) => (
            <span key={at} className="absolute -translate-x-1/2" style={{ left: `${left}%` }}>
              {clock(at)}
            </span>
          ))}
        </div>
      </div>
      <ul className="hour-key mt-1 flex gap-5 text-sm text-muted">
        <li><i className="down" />unten</li>
        <li><i className="maybe" />unsicher</li>
        <li><i className="up" />oben</li>
      </ul>
    </>
  );
}
