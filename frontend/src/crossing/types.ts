/** Antwort von GET /api/forecast. Alle Zeiten sind Unix-Zeitstempel in Sekunden. */
export interface ForecastResponse {
  now: number;
  /** Stand der Zugdaten, null: noch nie geladen */
  fetchedAt: number | null;
  closures: Closure[];
  /** Zahl der Meldungen, aus denen gelernt wird */
  measured: number;
  /** Meldungen der letzten zehn Minuten, älteste zuerst */
  reports: Report[];
}

export interface Closure {
  from: number;
  to: number;
  /** Ab hier kann sie schon unten sein, bis late noch */
  early: number;
  late: number;
  trains: Train[];
}

export interface Train {
  type: string;
  number: string;
  destination: string;
  direction: 'augsburg' | 'sued';
  /** false: nur Fahrplan, noch keine Live-Zeit */
  live: boolean;
  delayMin: number;
  /** Zeitpunkt, zu dem der Zug etwa auf dem Übergang ist */
  crossesAt: number;
}

export type Edge = 'open' | 'close';

export interface Report {
  edge: Edge;
  at: number;
}
