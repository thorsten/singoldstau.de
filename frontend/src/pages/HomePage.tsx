import { useEffect, useState } from 'react';
import { ClosureList } from '../components/home/ClosureList';
import { GateScene } from '../components/home/GateScene';
import { HOUR, HourBar } from '../components/home/HourBar';
import { Planner, readMinutes } from '../components/home/Planner';
import { ReportPanel } from '../components/home/ReportPanel';
import { UnknownList } from '../components/home/UnknownList';
import { AGE_LIMIT, AGE_WARNING, applyReport, dataAge, upcoming, validReport, type GateView } from '../crossing/state';
import { headline } from '../crossing/texts';
import type { ForecastResponse, Report } from '../crossing/types';
import { useForecast } from '../crossing/useForecast';
import { useNow } from '../crossing/useNow';
import { clock } from '../lib/format';
import { quip } from '../lib/quips';

interface Head {
  view: GateView | null;
  word: string;
  sentence: string;
  quip: string;
  note: string | null;
}

/** Texte im Kopf. Zu alte Zugdaten ergeben keine Prognose, etwas ältere einen Hinweis. */
export function head(forecast: ForecastResponse | null, failed: boolean, own: Report | null, t: number): Head {
  if (forecast === null) {
    return failed
      ? { view: null, word: 'Keine Ahnung', sentence: 'Gerade kommen keine Zugdaten an.', quip: 'Raten kannst du auch selbst.', note: null }
      : { view: null, word: 'Moment', sentence: 'Die Züge werden geladen.', quip: '', note: null };
  }
  const age = dataAge(forecast, t);
  if (age > AGE_LIMIT) {
    const sentence = forecast.fetchedAt === null
      ? 'Gerade kommen keine Zugdaten an.'
      : `Die letzten Zugdaten sind von ${clock(forecast.fetchedAt)}. Das ist zu alt für eine Prognose.`;
    return { view: null, word: 'Keine Ahnung', sentence, quip: 'Raten kannst du auch selbst.', note: null };
  }
  const { report, hint } = validReport(forecast.reports, own, t);
  const view = applyReport(forecast.closures, t, report);
  const shown = report ?? hint;
  const outdated = age > AGE_WARNING ? `Zugdaten von ${clock(forecast.fetchedAt ?? t)}, neue Verspätungen fehlen.` : null;
  const note = shown === null ? outdated : `Um ${clock(shown.at)} gemeldet: ${shown.edge === 'close' ? 'geht zu' : 'geht auf'}.`;
  return { view, ...headline(view, t), quip: quip(view, t), note };
}

export function HomePage() {
  const { forecast, failed, skew } = useForecast();
  const t = useNow() + skew;
  const [own, setOwn] = useState<Report | null>(null);
  const [minutes, setMinutes] = useState(readMinutes);
  const { view, word, sentence, quip: line, note } = head(forecast, failed, own, t);
  const state = view?.state ?? 'unknown';
  const closures = view === null ? null : (forecast?.closures ?? null);

  // Kopfzeile und Kopf färben sich gemeinsam (styles/gate.css)
  useEffect(() => {
    document.documentElement.dataset['gate'] = state;
    return () => {
      delete document.documentElement.dataset['gate'];
    };
  }, [state]);

  return (
    <>
      <div className="gate-ground overflow-hidden text-white">
        <div className="container-page">
          <div aria-live="polite">
            <h1 className={`gate-word ${word.length > 6 ? 'long' : ''}`}>{word}</h1>
            <p className="min-h-14 max-w-md text-xl leading-7">{sentence}</p>
          </div>
          <p className="gate-quip min-h-6 font-bold">{line}</p>
          <p className={`mt-2 inline-block rounded-lg bg-black/25 px-3 py-1.5 ${note === null ? 'invisible' : ''}`}>{note ?? '–'}</p>
        </div>
        <GateScene state={state} closure={view?.closure ?? null} t={t} />
      </div>
      <div className="container-page">
        <section aria-labelledby="stunde" className="mt-9">
          <h2 id="stunde" className="text-2xl font-bold">
            Die nächsten 60 Minuten
          </h2>
          {closures === null ? (
            <p className="min-h-80 pt-1 text-muted">{state === 'unknown' && word === 'Moment' ? 'Einen Moment noch.' : 'Dafür brauche ich frische Zugdaten.'}</p>
          ) : (
            <>
              <HourBar closures={closures} t={t} pin={minutes} />
              <Planner closures={closures} t={t} value={minutes} onChange={setMinutes} />
            </>
          )}
        </section>
        <section aria-labelledby="liste" className="mt-9 min-h-72">
          <h2 id="liste" className="text-2xl font-bold">
            Wann sie zugeht
          </h2>
          {closures !== null && <ClosureList closures={upcoming(closures, t, t + HOUR)} />}
          {closures !== null && <UnknownList closings={(forecast?.unknown ?? []).filter(({ from, to }) => to > t && from < t + HOUR)} />}
        </section>
      </div>
      <ReportPanel onReport={setOwn} />
      <div className="container-page mt-8">
        <p className="max-w-2xl text-sm text-muted">
          <strong className="text-text">Das ist eine Prognose, kein Signal.</strong> Am Übergang zählen nur Schranke, Rotlicht und
          Andreaskreuz. Güterzüge und Züge ohne Halt kennt die Prognose nicht.{' '}
          {forecast !== null && forecast.measured > 0
            ? `Gelernt aus ${forecast.measured} ${forecast.measured === 1 ? 'Meldung' : 'Meldungen'}.`
            : 'Wie früh die Schranke schließt, ist bisher geschätzt.'}
        </p>
      </div>
    </>
  );
}
