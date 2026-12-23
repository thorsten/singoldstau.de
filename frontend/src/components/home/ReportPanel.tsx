import { useEffect, useRef, useState } from 'react';
import type { Edge, Report } from '../../crossing/types';

/** Wie app.report.throttle auf dem Server */
const PAUSE = 20_000;

const ANSWER = {
  matched: 'Danke! Deine Wartezeit war nicht umsonst.',
  unknown: 'Danke! Den Zug kannte ich noch gar nicht. Vermutlich Güter.',
  tooFast: 'Einmal reicht, danke. In ein paar Sekunden geht’s wieder.',
  failed: 'Das kam nicht an. Bitte später noch einmal.',
} as const;

async function send(edge: Edge): Promise<{ answer: keyof typeof ANSWER; at: number | null }> {
  try {
    const response = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ edge }),
    });
    if (!response.ok) {
      return { answer: response.status === 429 ? 'tooFast' : 'failed', at: null };
    }
    const { at, matched } = (await response.json()) as { at: number; matched: boolean };
    return { answer: matched ? 'matched' : 'unknown', at };
  } catch {
    return { answer: 'failed', at: null };
  }
}

/** Zwei Knöpfe für alle, die gerade davorstehen. Aus den Meldungen lernt der Server die echten Schließzeiten. */
export function ReportPanel({ onReport }: { onReport: (report: Report) => void }) {
  const [paused, setPaused] = useState(false);
  const [answer, setAnswer] = useState<keyof typeof ANSWER | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const report = async (edge: Edge) => {
    setPaused(true);
    timer.current = window.setTimeout(() => setPaused(false), PAUSE);
    const result = await send(edge);
    setAnswer(result.answer);
    if (result.at !== null) {
      onReport({ edge, at: result.at });
    }
  };

  const button = (edge: Edge, label: string) => (
    <button
      type="button"
      disabled={paused}
      onClick={() => void report(edge)}
      className="min-h-17 touch-manipulation rounded-xl bg-[#1b2a5e] px-3 text-lg font-bold text-white disabled:opacity-60"
    >
      {label}
    </button>
  );
  return (
    <section aria-labelledby="melden" className="mt-10 bg-sun py-8 text-[#121a33]">
      <div className="container-page">
        <h2 id="melden" className="text-2xl font-bold">
          Du stehst gerade davor?
        </h2>
        <p className="mt-2 max-w-xl">
          Mein Beileid. Mach was draus und tippe im richtigen Moment: Aus den Meldungen lernt die Prognose, wie früh die
          Schranke wirklich schließt.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {button('close', 'Geht gerade zu')}
          {button('open', 'Geht gerade auf')}
        </div>
        <p role="status" className="mt-3 min-h-6 font-bold">
          {answer === null ? '' : ANSWER[answer]}
        </p>
      </div>
    </section>
  );
}
