import type { Direction, OffsetSummary, TrainTypesResponse } from '../crossing/types';

const DIRECTIONS: { direction: Direction; label: string }[] = [
  { direction: 'augsburg', label: 'Nach Augsburg' },
  { direction: 'sued', label: 'Richtung Buchloe' },
];

/** −270 → "4:30 vor der Abfahrt", 30 → "0:30 nach der Abfahrt" */
export function offsetText(seconds: number): string {
  if (seconds === 0) {
    return 'bei der Abfahrt';
  }
  const amount = Math.abs(seconds);
  const time = `${Math.floor(amount / 60)}:${String(amount % 60).padStart(2, '0')}`;
  return `${time} ${seconds < 0 ? 'vor' : 'nach'} der Abfahrt`;
}

/** Wert einer Zelle samt Grundlage. Ohne Median: wie viele es schon sind */
export function summaryText(summary: OffsetSummary): string {
  const count = summary.reports === 1 ? 'einer Meldung' : `${summary.reports} Meldungen`;
  if (summary.median === null) {
    return summary.reports === 0 ? 'keine Meldungen' : `zu wenige (${summary.reports})`;
  }
  return `${offsetText(summary.median)}, aus ${count}`;
}

/** Gemeldete Schließzeiten je Zugart neben den Werten der Prognose. null: noch nichts geladen */
export function TrainTypeTable({ trainTypes, failed }: { trainTypes: TrainTypesResponse | null; failed: boolean }) {
  if (trainTypes === null) {
    return <p>{failed ? 'Die Zahlen dazu sind gerade nicht zu haben.' : 'Die Zahlen dazu werden geladen.'}</p>;
  }
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col" className="py-1 pr-3">Richtung</th>
              <th scope="col" className="py-1 pr-3">Zug</th>
              <th scope="col" className="py-1 pr-3">Geht zu</th>
              <th scope="col" className="py-1">Geht auf</th>
            </tr>
          </thead>
          <tbody>
            {DIRECTIONS.map(({ direction, label }) => {
              const rows = trainTypes.types.filter((row) => row.direction === direction);
              const model = trainTypes.model[direction];
              return [
                <tr key={direction} className="border-t border-current/20">
                  <th scope="row" rowSpan={rows.length + 1} className="py-1 pr-3 align-top font-normal">
                    {label}
                  </th>
                  <td className="py-1 pr-3">Prognose, alle</td>
                  <td className="py-1 pr-3">{offsetText(model.close)}</td>
                  <td className="py-1">{offsetText(model.open)}</td>
                </tr>,
                ...rows.map((row) => (
                  <tr key={`${direction}-${row.type}`}>
                    <td className="py-1 pr-3">{row.type}</td>
                    <td className="py-1 pr-3">{summaryText(row.close)}</td>
                    <td className="py-1">{summaryText(row.open)}</td>
                  </tr>
                )),
              ];
            })}
          </tbody>
        </table>
      </div>
      {trainTypes.types.length === 0 && <p>Bisher gibt es keine Meldung mit Live-Zeit, die einer Zugart zugeordnet ist.</p>}
    </>
  );
}
