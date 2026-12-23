# Deployment auf all-inkl

Gebaut und deployt wird ausschließlich in GitHub Actions (`.github/workflows/deploy.yml`), nie vom eigenen Rechner. Der
Workflow startet nach grüner CI für einen Push auf `main` dieses Repositorys oder manuell; CI-Läufe von Pull Requests, auch aus
Forks mit einem Branch namens `main`, lösen keinen Deploy aus. Aufbau wie bei Singoldtakt, aber **ohne Cronjob**.

## Einmalig einrichten

1. **Document Root** der Domain `singoldstau.de` im KAS auf das Unterverzeichnis `public/` stellen.
2. **PHP-Version** im KAS auf 8.5 stellen, **MariaDB-Datenbank** anlegen.
3. **`.env.local`** per FTP ins Projektverzeichnis legen (wird vom Deploy nie überschrieben):

   ```dotenv
   APP_ENV=prod
   APP_SECRET=<32 zufällige Hex-Zeichen>
   DATABASE_URL="mysql://<user>:<passwort>@localhost:3306/<db>?serverVersion=<Version aus dem KAS>&charset=utf8mb4"
   IMPORT_TOKEN=<openssl rand -hex 32>
   ```

4. **GitHub Secrets** (Environment `production`): `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`, `IMPORT_TOKEN` (gleicher Wert
   wie in `.env.local`). Optional als Variablen: `APP_URL`, `FTP_SERVER_DIR`.
5. **Kontakt:** Das Impressum nennt `thorsten@singoldtakt.de`. Soll eine eigene Adresse hin, `ImprintPage.tsx` anpassen.

## Ablauf eines Deploys

1. `composer install --no-dev`, Vite-Build, `.env.prod` mit `APP_BUILD_ID` (Hash des ausgecheckten Commits).
2. FTP-Sync des Codes (inkrementell über die Sync-State-Datei der FTP-Deploy-Action), noch ohne `.env.prod`.
3. `.env.prod` als eigener, letzter Upload (eigene State-Datei `.ftp-deploy-env-state.json`). Erst damit wechselt der Server
   auf das neue Cache-Verzeichnis; käme die Datei früher an, würde eine Anfrage mitten im Upload den Container aus halb altem
   Code bauen, und prod baut ihn nie neu.
4. `POST /api/internal/migrate` mit Bearer-Token: führt Doctrine-Migrationen aus und löscht die Container-Caches älterer
   Builds. Jeder Build hat über `APP_BUILD_ID` ein eigenes Cache-Verzeichnis, weil sich ohne SSH kein Cache leeren lässt.
5. Smoke-Test: Startseite, `/api/meta` und `/api/internal/migrate` ohne Token (muss 401 liefern).

## Fehlersuche

- **„Keine Ahnung“ auf der Startseite:** `/api/meta` zeigt mit `fetchedAt`, wann zuletzt Zugdaten kamen. Dann
  `https://www.singoldtakt.de/api/board` prüfen.
- **404 auf `/api/*` mit Apache-Fehlerseite:** `public/.htaccess` fehlt auf dem Server.
- **Leere 500 ohne `var/log/`:** Typisch `.env` fehlt, `APP_SECRET` leer oder falsche PHP-Version.
- **Dateien mit Punkt fehlen:** `.ftp-deploy-sync-state.json` per FTP löschen und den Deploy neu starten.
