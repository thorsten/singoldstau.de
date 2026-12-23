import type { Closure, ForecastResponse, Report } from './types';

export type Gate = 'up' | 'closing' | 'down' | 'opening';

export interface GateView {
  state: Gate;
  /** Laufende, sonst nächste Schließung */
  closure: Closure | null;
  /** Nächster Wechsel; null: unbekannt */
  until: number | null;
}

/** So lange schlägt eine Meldung die Prognose (Sekunden) */
export const REPORT_VALID = 240;
/** Ältere Zugdaten bekommen einen Hinweis, noch ältere gar keine Prognose mehr */
export const AGE_WARNING = 600;
export const AGE_LIMIT = 1800;

/** Zustand laut Prognose. closing: geht wohl gleich zu, opening: geht wohl gerade auf */
export function stateAt(closures: Closure[], t: number): GateView {
  const down = closures.find((closure) => t >= closure.from && t < closure.to);
  if (down) {
    return { state: 'down', closure: down, until: down.to };
  }
  const closing = closures.find((closure) => t >= closure.early && t < closure.from);
  if (closing) {
    return { state: 'closing', closure: closing, until: closing.from };
  }
  const next = closures.find((closure) => closure.from > t) ?? null;
  const opening = closures.some((closure) => t >= closure.to && t < closure.late);
  return { state: opening ? 'opening' : 'up', closure: next, until: next?.from ?? null };
}

/** Meldung, die gerade zählt: die eigene sofort, fremde erst, wenn zwei dasselbe sagen. hint: gemeldet, zählt noch nicht */
export function validReport(reports: Report[], own: Report | null, t: number): { report: Report | null; hint: Report | null } {
  const fresh = reports.filter((report) => t - report.at < REPORT_VALID);
  const last = fresh.at(-1) ?? null;
  const agreed = last !== null && fresh.filter((report) => report.edge === last.edge).length >= 2 ? last : null;
  const mine = own !== null && t - own.at < REPORT_VALID && (agreed === null || own.at >= agreed.at) ? own : null;
  const report = mine ?? agreed;
  return { report, hint: report === null ? last : null };
}

/** Prognose, von einer gültigen Meldung überstimmt */
export function applyReport(closures: Closure[], t: number, report: Report | null): GateView {
  const guess = stateAt(closures, t);
  // Eine Meldung „geht zu“ gilt der Schließung, in deren Nähe sie fiel. Ist die vorbei, sagt sie nichts mehr
  const over = report !== null && closures.some((closure) => closure.to <= t && report.at > closure.from - REPORT_VALID && report.at < closure.to);
  if (report?.edge === 'close' && guess.state !== 'down' && !over) {
    // Kommt laut Prognose gleich eine Schließung, ist es diese. Sonst ein Zug, den die Daten nicht kennen
    const known = guess.closure !== null && guess.closure.from - t < REPORT_VALID ? guess.closure : null;
    return { state: 'down', closure: known, until: known?.to ?? null };
  }
  if (report?.edge === 'open' && guess.state === 'down' && report.at > (guess.closure?.from ?? 0)) {
    const next = closures.find((closure) => closure.from > t) ?? null;
    return { state: 'up', closure: next, until: next?.from ?? null };
  }
  return guess;
}

export interface Segment {
  kind: 'up' | 'maybe' | 'down';
  from: number;
  to: number;
}

/** Abschnitte für den Schrankenbaum, lückenlos von start bis end */
export function segments(closures: Closure[], start: number, end: number): Segment[] {
  const inside = closures.flatMap(({ early, from, to, late }) => [early, from, to, late]).filter((t) => t > start && t < end);
  const edges = [...new Set([start, ...inside, end])].sort((a, b) => a - b);
  const result: Segment[] = [];
  edges.slice(1).forEach((to, index) => {
    const from = edges[index] ?? start;
    const { state } = stateAt(closures, (from + to) / 2);
    const kind = state === 'up' || state === 'down' ? state : 'maybe';
    const last = result.at(-1);
    if (last?.kind === kind) {
      last.to = to;
    } else {
      result.push({ kind, from, to });
    }
  });
  return result;
}

/** Schließungen, die zwischen start und end laufen */
export function upcoming(closures: Closure[], start: number, end: number): Closure[] {
  return closures.filter((closure) => closure.to > start && closure.from < end);
}

/** Sekunden, die sie zwischen start und end voraussichtlich unten ist */
export function downtime(closures: Closure[], start: number, end: number): number {
  return upcoming(closures, start, end).reduce((sum, { from, to }) => sum + Math.min(end, to) - Math.max(start, from), 0);
}

export function dataAge(forecast: ForecastResponse, t: number): number {
  return forecast.fetchedAt === null ? Infinity : t - forecast.fetchedAt;
}
