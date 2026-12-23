# singoldstau.de

**Bahnschranke oben oder unten?** SingoldStau sagt voraus, ob die Schranke am Bahnhof Schwabmünchen oben oder unten ist,
jetzt und in den nächsten 60 Minuten. Wer davorsteht, kann melden, wann sie auf- oder zugeht; daraus lernt die Prognose
die echten Schließzeiten. Schwesterprojekt von [Singoldtakt](https://www.singoldtakt.de) und
[Singoldstrom](https://www.singoldstrom.de).

- Backend: Symfony 8 / PHP 8.5, MariaDB, reine JSON-API unter `/api`
- Frontend: React 19, TypeScript, Tailwind CSS 4, Vite (`frontend/`), installierbar als PWA
- Daten: Abfahrtstafel von Singoldtakt (`/api/board`), dort aus DB OpenBoards

## Lokal starten

```
make hooks          # Git-Hooks aktivieren: commitlint, schnelle Checks vor dem Commit, make check vor dem Push
make up             # Docker-Umgebung: App http://localhost:8080, Vite :5173, Adminer :8081
make install        # Composer-Abhängigkeiten (npm installiert der node-Service beim Start)
make db-reset       # Dev-Datenbank anlegen und migrieren
```

Läuft gleichzeitig ein Schwesterprojekt, andere Ports wählen:
`HTTP_PORT=8090 VITE_PORT=5183 DB_PORT=3317 ADMINER_PORT=8091 make up`

Prüfen wie die CI: `make check` (Mago, Migrationen gegen MariaDB mit `doctrine:schema:validate`, PHPUnit mit Coverage ≥ 80 %,
`tsc`, Vitest mit Coverage ≥ 80 %, Vite-Build, Playwright, Lighthouse-Budget). Ohne Docker, z. B. in einer Sandbox:
`LOCAL=1` an `make` bzw. an `git commit`/`git push` hängen.

## API

- `GET /api/forecast`: Schließungen der nächsten Stunden mit Zügen, Stand der Zugdaten, Meldungen der letzten zehn Minuten,
  mittlerer Fehler der Prognose gegenüber den Meldungen, Zeiten mit häufigen Meldungen ohne Zug auf der Tafel
- `POST /api/reports` mit `{"edge": "close"}` oder `{"edge": "open"}`: Meldung vom Übergang, höchstens eine je Anschluss alle
  20 Sekunden
- `GET /api/train-types`: Median der gemeldeten Schließzeiten je Zugart und Richtung neben den Werten, mit denen die
  Prognose rechnet
- `GET /api/meta`: Build und Stand der Zugdaten

## Dokumentation

- [docs/DECISIONS.md](docs/DECISIONS.md) – getroffene Entscheidungen
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) – Deployment auf all-inkl, Secrets
