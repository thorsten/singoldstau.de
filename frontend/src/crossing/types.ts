/** Antwort von GET /api/forecast. Alle Zeiten sind Unix-Zeitstempel in Sekunden. */
export interface ForecastResponse {
  now: number;
  /** Stand der Zugdaten, null: noch nie geladen */
  fetchedAt: number | null;
  closures: Closure[];
  /** Zeiten, zu denen die Schranke öfter ohne Zug auf der Tafel gemeldet wurde. Hinweis, keine Prognose */
  unknown: UnknownClosing[];
  /** Zahl der Meldungen, aus denen gelernt wird */
  measured: number;
  accuracy: Accuracy;
  /** Meldungen der letzten zehn Minuten, älteste zuerst */
  reports: Report[];
}

/** Abstand zwischen Prognose und Meldungen, über die letzten Meldungen mit Zug und Live-Zeit */
export interface Accuracy {
  reports: number;
  /** Median in Sekunden, null: noch zu wenige Meldungen */
  medianError: number | null;
}

export interface Closure {
  from: number;
  to: number;
  /** Ab hier kann sie schon unten sein, bis late noch */
  early: number;
  late: number;
  trains: Train[];
}

export interface UnknownClosing {
  from: number;
  to: number;
  /** An so vielen der letzten `of` Tage kam in dieser Zeit eine Meldung ohne passenden Zug */
  days: number;
  of: number;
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

export type Direction = Train['direction'];

/** Antwort von GET /api/train-types. Versatz in Sekunden zur Abfahrt, negativ: davor */
export interface TrainTypesResponse {
  /** Werte, mit denen die Prognose rechnet, über alle Zugarten gelernt */
  model: Record<Direction, { close: number; open: number }>;
  /** Je Zugart und Richtung, nur mit mindestens einer Meldung */
  types: TrainTypeOffsets[];
}

export interface TrainTypeOffsets {
  type: string;
  direction: Direction;
  close: OffsetSummary;
  open: OffsetSummary;
}

export interface OffsetSummary {
  reports: number;
  /** Median der gemeldeten Versätze, null: noch zu wenige Meldungen */
  median: number | null;
}
