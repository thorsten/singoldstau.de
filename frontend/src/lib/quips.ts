import type { GateView } from '../crossing/state';
import { hourOf } from './format';

/*
 * Die Stimme der Schranke. Regeln: Jeder Spruch passt zur Prognose, keiner geht auf Kosten von Personen,
 * und keiner ermuntert dazu, noch schnell durchzufahren. Die Fakten stehen immer in der Zeile darüber.
 */

/** Gleicher Zug, gleicher Spruch: Sonst wechselt die Zeile beim Lesen. */
function pick(pool: readonly string[], key: string): string {
  let hash = 7;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return pool[hash % pool.length] ?? '';
}

export function quip(view: GateView, t: number): string {
  const { closure } = view;
  const hour = hourOf(t);
  const night = hour >= 23 || hour < 5;
  const key = `${view.state}${closure?.trains[0]?.number ?? hour}`;
  const left = view.until ? view.until - t : null;

  if (view.state === 'closing') {
    return pick(['Jetzt bloß nicht sportlich werden.', 'Das Rotlicht meint auch dich.', 'Der Zug gewinnt. Immer.'], key);
  }
  if (view.state === 'opening') {
    return pick(['Bitte nicht klatschen.', 'Du hast es geschafft. Bis zum nächsten Mal.', 'Willkommen auf der anderen Seite.'], key);
  }

  if (view.state === 'down') {
    if (left === null || closure === null) {
      return 'Güterzug, Sonderzug, Geisterzug: Such dir was aus.';
    }
    if (left < 60) {
      return pick(['Gleich. Wirklich.', 'Haltung annehmen, es geht bald los.', 'Endspurt. Also für die Schranke.'], key);
    }
    const late = Math.max(0, ...closure.trains.map((train) => train.delayMin));
    if (late >= 2) {
      return `Der Zug ist ${late} Minuten zu spät. Du jetzt auch.`;
    }
    if (closure.to - closure.from > 330) {
      return 'Zwei Züge, eine Schranke. Mengenrabatt gibt es nicht.';
    }
    if (left > 170) {
      return pick(['Motor aus, Lieblingslied an. Es reicht bis zum Schluss.', 'Genau die richtige Zeit für die lange Sprachnachricht.', 'Hier haben schon Leute Freundschaften geschlossen. Vermutlich.'], key);
    }
    return pick(['Winken hilft nicht. Schadet aber auch nicht.', 'Schau mal in den Rückspiegel: Du bist nicht allein.', 'Hupen ist zwecklos. Die Schranke hört nur auf Züge.'], key);
  }

  if (left === null) {
    return 'Sogar die Schranke schläft.';
  }
  if (night) {
    return pick(['Um diese Zeit warten hier nur noch Füchse.', 'Alles ruhig. Verdächtig ruhig.'], key);
  }
  if (left < 300) {
    return 'Sie wärmt sich schon auf.';
  }
  const pool = ['Genieß es. Das ist hier nicht selbstverständlich.', 'Sie macht Pause. Stör sie nicht.', 'Ja, wirklich. Wir haben auch zweimal hingeschaut.'];
  if (hour < 9) {
    pool.push('Erst Kaffee, dann Schranke.');
  }
  if (hour >= 16 && hour < 20) {
    pool.push('Du hast Feierabend. Sie nicht.');
  }
  return pick(pool, key);
}

/** Was man in der Wartezeit einer Stunde sonst schaffen würde. */
export function worth(seconds: number): string {
  const minutes = seconds / 60;
  if (minutes < 4) {
    return 'Das reicht für einen Espresso.';
  }
  if (minutes < 8) {
    return 'Das ist ein weich gekochtes Ei.';
  }
  if (minutes < 11) {
    return 'Das ist eine Portion Spaghetti, al dente.';
  }
  if (minutes < 16) {
    return 'Das ist eine Tiefkühlpizza.';
  }
  if (minutes < 25) {
    return 'Das ist ein ordentlicher Mittagsschlaf.';
  }
  return 'Das ist eine ganze Folge deiner Serie.';
}
