import { ThemeToggle } from '../../theme/ThemeToggle';

/** Kopfzeile; auf der Startseite in der Farbe der Schranke (styles/gate.css) */
export function Header() {
  return (
    <header className="gate-ground pt-[env(safe-area-inset-top)] text-white">
      <div className="container-page flex items-center justify-between gap-4 py-3">
        <a href="/" className="inline-flex min-h-11 flex-wrap items-center content-center gap-x-3 font-display text-xl tracking-tight">
          {/* Das Logo ist das App-Icon; der Schriftzug daneben nennt den Namen, deshalb ohne Alternativtext */}
          <img src="/favicon.svg" alt="" width={28} height={28} className="rounded-md ring-1 ring-white/30" />
          <span>
            Singold<strong className="font-bold">Stau</strong>
          </span>
          <span className="font-sans text-base tracking-normal text-white/85">Oben oder unten?</span>
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
