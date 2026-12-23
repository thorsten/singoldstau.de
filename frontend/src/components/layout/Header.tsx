import { ThemeToggle } from '../../theme/ThemeToggle';

/** Kopfzeile; auf der Startseite in der Farbe der Schranke (styles/gate.css) */
export function Header() {
  return (
    <header className="gate-ground pt-[env(safe-area-inset-top)] text-white">
      <div className="container-page flex items-center justify-between gap-4 py-3">
        <a href="/" className="inline-flex min-h-11 flex-wrap items-baseline content-center gap-x-3 font-display text-xl tracking-tight">
          <span>
            Singold<strong className="font-bold">stau</strong>
          </span>
          <span className="font-sans text-base tracking-normal text-white/85">Isch se zu?</span>
        </a>
        <ThemeToggle />
      </div>
    </header>
  );
}
