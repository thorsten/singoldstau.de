# Fixtures der eigenen API

`forecast.json` ist die Antwort von `/api/forecast`, erzeugt aus der echten Abfahrtstafel in
`tests/Fixtures/singoldtakt/board.json` (23.12.2026, 13:15:54 Uhr) mit den geschätzten Startwerten. `now` und `fetchedAt`
sind auf diesen Zeitpunkt gesetzt. Vitest, Playwright und Lighthouse nutzen dieselbe Datei.

Ändert sich das Modell in `src/Crossing/Forecast.php`, muss sie neu erzeugt werden.

`train-types.json` ist die Antwort von `/api/train-types` ohne Meldungen: die geschätzten Startwerte und keine Zugart.
