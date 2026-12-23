import type { Closure, Train } from '../../crossing/types';
import { clock, shortStation } from '../../lib/format';

function trainName({ type, destination, delayMin, live }: Train): string {
  const note = !live ? ' (nur Fahrplan)' : delayMin > 0 ? ` (+${delayMin})` : '';
  return `${type} nach ${shortStation(destination)}${note}`;
}

/** Die Schließungen der nächsten Stunde mit ihren Zügen */
export function ClosureList({ closures }: { closures: Closure[] }) {
  if (closures.length === 0) {
    return <p className="mt-3 text-muted">In der nächsten Stunde gar nicht. Zumindest nicht für einen Zug, den wir kennen.</p>;
  }
  return (
    <ol aria-label="Schließungen" className="mt-3">
      {closures.map(({ from, to, trains }) => (
        <li key={trains.map(({ number }) => number).join()} className="grid grid-cols-[1fr_auto] gap-x-4 border-t border-line py-3 sm:grid-cols-[8rem_1fr_auto]">
          <strong className="whitespace-nowrap tabular-nums">
            {clock(from)} – {clock(to)}
          </strong>
          <span className="order-last col-span-2 sm:order-none sm:col-span-1">{trains.map(trainName).join(', ')}</span>
          <span className="text-muted">{Math.round((to - from) / 60)} min</span>
        </li>
      ))}
    </ol>
  );
}
