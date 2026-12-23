import type { UnknownClosing } from '../../crossing/types';
import { clock } from '../../lib/format';

/** Zeiten, zu denen die Schranke öfter ohne Zug auf der Tafel gemeldet wurde. Nichts davon ist eine Prognose. */
export function UnknownList({ closings }: { closings: UnknownClosing[] }) {
  if (closings.length === 0) {
    return null;
  }
  return (
    <div className="mt-6">
      <h3 className="font-bold">Vielleicht außerdem</h3>
      <ul aria-label="Mögliche Schließungen ohne bekannten Zug" className="mt-1">
        {closings.map(({ from, to, days, of }) => (
          <li key={from} className="border-t border-line py-3 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-x-4">
            <strong className="block whitespace-nowrap tabular-nums">
              {clock(from)} – {clock(to)}
            </strong>
            <span>
              an {days} der letzten {of} Tage ohne Zug auf der Tafel gemeldet
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">Vermutlich Güterzüge. Ob heute einer kommt, steht nirgends.</p>
    </div>
  );
}
