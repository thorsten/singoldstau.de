# Singoldstau

Prognose für den Bahnübergang Landsberger Straße (St 2027) am Bahnhof Schwabmünchen: Ist die Schranke oben oder unten, jetzt
und in den nächsten 60 Minuten? Schwesterprojekt von Singoldtakt (`thorsten/singoldtakt.de`), das die Vorlage für Aufbau,
Tooling, CI, Hooks und Deployment ist: Was dort gelöst ist, wird übernommen und nicht neu erfunden.

Entscheidungen stehen mit Begründung in `docs/DECISIONS.md`.

## Stack
- Backend: Symfony 8, PHP 8.5, Doctrine, MariaDB. Reine JSON-API unter `/api`.
- Frontend: React 19, TypeScript (strict), Tailwind CSS 4, Vite in `frontend/`, Build nach `public/build` (pentatrion/vite-bundle).
- Lokal: Docker Compose (`compose.yaml`, `make help` zeigt alle Befehle). App unter http://localhost:8080, Vite unter :5173, Adminer unter :8081.
- Hosting: all-inkl, **nur FTP, kein SSH**. Kein Cronjob: Die Zugdaten holt die erste
  Anfrage je Minute.

## Aufbau
- `src/Crossing/Forecast.php` ist das Schrankenmodell, reine Rechnung ohne I/O. Es lebt nur im Backend; die Oberfläche bekommt
  fertige Schließungen (`/api/forecast`) und rechnet nur Anzeige (`frontend/src/crossing/`).
- `src/Board/` holt die Abfahrten von Singoldtakt, `src/Crossing/OffsetLearner.php` lernt aus den Meldungen in `reports`.
- Sprüche stehen gesammelt in `frontend/src/lib/quips.ts`.
- Zeiten sind in API und Modell Unix-Sekunden, in der Datenbank UTC, angezeigt wird Ortszeit.

## Regeln
- Sprache in UI und Doku: Deutsch. Code, Bezeichner und Commits: Englisch.
- Commits nach **Conventional Commits**: `<type>(<scope>): <description>`, Beschreibung im Imperativ, klein geschrieben, ohne Punkt.
  - Typen: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
  - Scopes: `api`, `forecast`, `reports`, `frontend`, `ui`, `docker`, `deploy`, `deps`
  - Breaking Changes mit `!` und `BREAKING CHANGE:` im Body
  - Keine `Co-Authored-By`-Zeile und kein „Generated with Claude Code“ in Commits oder PR-Beschreibungen.
  - Ein Commit pro logischer Änderung. Der Hook `.githooks/commit-msg` prüft mit commitlint und `commitlint.config.mjs`, also mit denselben Regeln wie die CI. Nur die Scopes oben sind erlaubt, sonst keinen Scope angeben.
- Testabdeckung mindestens 80 %, sowohl Backend (PHPUnit 13) als auch Frontend (Vitest). Die CI bricht darunter ab.
- Lokal läuft alles, was die CI prüft, bevor es dort landet. Die Git-Hooks (`make hooks`) erzwingen das für Menschen und Agenten:
  - `commit-msg`: commitlint
  - `pre-commit`: `make precommit` (Mago lint, format, analyze, `tsc --noEmit`)
  - `pre-push`: commitlint über die neuen Commits und `make check` (zusätzlich Migrationen gegen MariaDB mit `doctrine:schema:validate`, PHPUnit und Vitest mit Coverage ≥ 80 %, Vite-Build, Playwright mit `make e2e` und das Lighthouse-Budget mit `make lighthouse`)
- Agenten führen diese Checks selbst aus: `make precommit` vor jedem Commit, `make check` und commitlint vor jedem Merge, Push oder „fertig“. Kommt ein neuer Check in `.github/workflows/ci.yml` dazu, gehört er auch in `make check`.
- Kann ein Check in der Umgebung nicht laufen (z. B. MariaDB oder Docker in einer Sandbox), ihn mit dem nächstbesten Ersatz ausführen und im Bericht ausdrücklich nennen, was nicht geprüft wurde. `--no-verify` nur in diesem Fall und nie stillschweigend.
- Im Frontend kein `any`.
- Gebaut wird ausschließlich in GitHub Actions (Composer ohne Dev-Pakete, Vite-Build). Deployment per FTP auf all-inkl aus der Action, nie manuell vom Rechner.
- Externe HTTP-Calls (Singoldtakt) in Tests immer mocken. Die Fixture ist eine echte Antwort.
- Keine Daten erfinden. Fehlt eine Zahl, nachfragen oder als offen markieren. Geschätzte Werte heißen auch auf der Seite so.
- Ändert sich das Modell, gehören `/methodik` und `frontend/e2e/fixtures/forecast.json` in denselben Commit.
- Es ist eine Prognose: „voraussichtlich“ und der Hinweis auf Schranke, Rotlicht und Andreaskreuz bleiben auf der Startseite.
- Sprüche: trocken, passend zur Lage, nie auf Kosten von Personen, und keiner ermuntert, noch schnell durchzufahren.
- Zu Meldungen wird nichts über die Person gespeichert, auch keine IP-Adresse und kein Hash davon in der Datenbank.
- Zugarten nennen (RE, BRB), keine Betreiberfirmen, solange nicht geprüft ist, wer fährt.
- Keine Cookies, kein Tracking, keine Drittanbieter-Skripte, keine extern geladenen Fonts.
- Keine Marken oder Logos der Bahn oder der BRB. Die Seite darf nicht wie ein offizielles Angebot wirken; Footer-Hinweis
  „kein Angebot der Bahn, der BRB oder der Stadt“.
- Interne Endpoints (`/api/internal/*`) nur mit Token; Tokenvergleich mit `hash_equals`.
- Zugangsdaten, API-Schlüssel und Tokens nur in `.env.local` und in den Secrets von GitHub. Nie auslesen, nie ausgeben,
  nie in Dateien schreiben, die ins Repository gehen.
- Quellenangaben („DB InfraGO AG, OpenBoards, über Singoldtakt“, nicht „Open Data“, das ist nicht bestätigt; OpenStreetMap)
  immer im Footer.
- Vor Unumkehrbarem fragen: Repository veröffentlichen, auf `main` pushen, deployen, Daten löschen.
