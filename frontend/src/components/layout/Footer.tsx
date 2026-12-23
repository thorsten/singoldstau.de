import { ExternalLink } from './ExternalLink';

const LINK = 'inline-flex min-h-11 items-center underline underline-offset-2 hover:text-text';

const PAGES = [
  { href: '/methodik', label: 'Methodik' },
  { href: '/impressum', label: 'Impressum' },
  { href: '/datenschutz', label: 'Datenschutz' },
];

/** Fußzeile: woher die Daten kommen, wer das macht. Quellen stehen immer hier (CLAUDE.md). */
export function Footer() {
  return (
    <footer className="mt-6 pb-[env(safe-area-inset-bottom)] text-sm text-muted">
      <div className="container-page">
        <p className="max-w-2xl border-t border-line pt-6">
          Zugdaten: DB InfraGO AG, OpenBoards, über{' '}
          <ExternalLink className="underline underline-offset-2 hover:text-text" href="https://www.singoldtakt.de">
            SingoldTakt
          </ExternalLink>
          . Karte: © OpenStreetMap-Mitwirkende. Ein privates Projekt aus Schwabmünchen, kein Angebot der Bahn, der BRB oder der
          Stadt.
        </p>
        <nav aria-label="Weitere Seiten" className="pb-8 pt-2">
          <ul className="flex flex-wrap gap-x-6">
            {PAGES.map(({ href, label }) => (
              <li key={href}>
                <a className={LINK} href={href}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
