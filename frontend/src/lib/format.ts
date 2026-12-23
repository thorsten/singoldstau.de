/** Zeiten und Namen für die Seite. Zeiten immer in Ortszeit Schwabmünchen. */
const CLOCK = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
const HOUR = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23' });

/** Unix-Sekunden → "13:29" */
export function clock(seconds: number): string {
  return CLOCK.format(seconds * 1000);
}

/** Stunde in Ortszeit, 0 bis 23 */
export function hourOf(seconds: number): number {
  return Number(HOUR.format(seconds * 1000));
}

/** 170 → "3 Minuten", 50 → "eine Minute" */
export function minutes(seconds: number): string {
  const count = Math.max(1, Math.round(seconds / 60));
  return count === 1 ? 'eine Minute' : `${count} Minuten`;
}

/** Wie minutes, nach "in etwa": "in etwa einer Minute" */
export function inMinutes(seconds: number): string {
  return minutes(seconds).replace('eine ', 'einer ');
}

/** "Augsburg Hbf" → "Augsburg", "Kempten(Allgäu)Hbf" → "Kempten" */
export function shortStation(name: string): string {
  return name.replace(/\(.*?\)/g, '').replace(/\s*Hbf$/, '').trim();
}
