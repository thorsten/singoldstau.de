# Entscheidungen

## Vorlage: Singoldtakt, Stand `a223d2e`

Übernommen: Kernel, Token-Prüfung für `/api/internal/*`, Migrations-Endpoint, Twig-Hülle, Theme-Umschalter, Hooks, CI, Deploy,
Docker Compose, Mago, Playwright, Lighthouse, Service Worker. Entfernt: Sammler, Archiv, Statistik, Cron und Cron-Token,
dazu die Pakete, die hier niemand braucht (Mailer, Validator, Serializer, Fixtures-Bundle).

Vorher gab es eine Fassung ohne Framework mit JSON-Dateien. Sie wurde vor dem ersten Einsatz durch diese ersetzt: Meldungen
gehören in eine Datenbank, und Migrationen, Zugangsdaten und Deployment sind in Singoldtakt schon gelöst.

## Schließzeiten sind geschätzt, bis Meldungen sie ersetzen

Der Übergang liegt laut OpenStreetMap rund 250 m südlich der Bahnhofsmitte, direkt hinter dem Bahnsteigende. Daraus folgt die
Reihenfolge: Richtung Augsburg quert der Zug erst und hält dann, Richtung Buchloe hält er erst und quert dann. Die
Sekundenwerte in `Offsets` sind so gewählt, dass eine Schließung 3½ bis 4 Minuten dauert; der Betreiber schätzt 3 bis 5.
Gemessen ist nichts davon.

Gelernt wird mit dem Median der letzten 60 Meldungen je Richtung und Kante, der Schätzwert zählt wie fünf Meldungen. Ergibt
das weniger als eine Minute Schließung, gilt für die Richtung wieder die Schätzung. Meldungen zu Zügen ohne Live-Zeit zählen
nicht, weil eine unbekannte Verspätung wie ein falscher Versatz aussähe. Zugart und Zugnummer werden mitgespeichert: So lässt
sich später prüfen, ob RE und BRB sich unterscheiden.

## Zugarten: erst zeigen, dann entscheiden

Ob RE und BRB die Schranke unterschiedlich lange schließen, ist nicht bekannt. `/methodik` zeigt je Zugart und Richtung
den Median der letzten 60 Meldungen mit Live-Zeit, ab fünf Meldungen, und daneben die Werte des Modells. Ohne Schätzwert:
Die Tabelle soll zeigen, was gemeldet wurde, nicht was erwartet wird. Die Prognose lernt weiter über alle Zugarten
gemeinsam. Getrennt lernen lohnt sich erst, wenn die Tabelle über Wochen einen Unterschied zeigt, der größer ist als der
mittlere Fehler; dann je Zugart nur mit eigener Mindestzahl, sonst gilt der gemeinsame Wert.

## Trefferquote: Fehler gegenüber der Prognose von damals

Zu jeder zugeordneten Meldung steht in `reports`, welchen Versatz die Prognose in dem Moment erwartete. Der Abstand dazu ist
der Fehler; `/methodik` zeigt den Median der Beträge über die letzten 60 Meldungen mit Live-Zeit, ab fünf Meldungen. Der
Vergleich mit den heutigen Werten wäre geschönt: Die sind aus genau diesen Meldungen gelernt.

Die Zahl ist nach oben begrenzt. Eine Meldung, die mehr als vier Minuten neben jeder vorhergesagten Schließung liegt, gehört zu
keinem Zug und zählt nicht mit. Meldungen aus der Zeit vor dieser Spalte haben keinen Vergleichswert und fehlen ebenfalls.

## Schließungen ohne bekannten Zug: Hinweis, keine Prognose

Meldungen ohne passenden Zug zeigen, wann Güterzüge und Durchfahrten kommen. Der Tag ist in Viertelstunden geteilt (Ortszeit);
wurde in einer davon an mindestens 3 der letzten 28 Tage ohne Zug gemeldet, nennt die Startseite sie unter „Vielleicht
außerdem“. Gezählt werden Tage: Zu und auf eines Zuges sind zwei Meldungen, und eine Person an einem Tag soll keine Gewohnheit
erzeugen. Die Schwellen sind gewählt, nicht gemessen.

In Anzeige, Balken und Planer geht der Hinweis nicht ein: Ob der Zug heute fährt, weiß niemand, und ein „voraussichtlich
unten“ aus drei Meldungen wäre mehr, als die Daten hergeben. **Offen:** Wochentage werden nicht unterschieden, obwohl
Güterzüge am Wochenende seltener fahren dürften; und ein Zug, der mal um 14:13 und mal um 14:17 kommt, verteilt sich auf zwei
Viertelstunden und braucht länger bis zur Schwelle.

Meldungen bei zu alten Zugdaten bekommen `stale`: Ihnen fehlt der Zug nur, weil nicht zugeordnet wurde. Zeilen aus der Zeit
vor dieser Spalte gelten als nicht `stale`.

## Zugdaten von Singoldtakt statt eigenem Sammler

`/api/board` ist öffentlich und liefert Abfahrten mit Live-Zeit für drei Stunden. Ein zweiter Sammler würde dieselbe
Schnittstelle der Bahn doppelt belasten. Preis: Der Sammler läuft alle fünf Minuten, dazu eine Minute Cache hier. Reicht das
nicht, müsste Singoldtakt öfter abrufen, wenn ein Zug nahe ist.

Die Tafel kennt nur Abfahrten. Züge, die in Schwabmünchen enden, fehlen deshalb, befahren den Übergang aber auch nicht.
Güterzüge und Durchfahrten fehlen in jedem Fall.

Kein Cronjob: Die erste Anfrage je Minute holt die Tafel. Fällt Singoldtakt aus, bleibt der letzte Stand; ab 10 Minuten sagt
die Seite, wie alt er ist, ab 30 Minuten gibt es keine Prognose mehr. Abgefahrene Züge bleiben fünf Minuten erhalten, weil die
Schranke Richtung Buchloe nach der Abfahrt noch unten ist.

## Das Modell lebt nur im Backend

Der Server liefert fertige Schließungen, die Oberfläche rechnet nur Anzeige. So gibt es die Regeln einmal. Auch Zeitpunkt, Zug
und Versatz einer Meldung bestimmt der Server; der Browser schickt nur „zu“ oder „auf“.

## Meldungen: Wirkung und Missbrauch

Eine Meldung gilt auf dem eigenen Gerät sofort und vier Minuten lang. Bei anderen ändert sie die Anzeige erst, wenn zwei
dasselbe sagen; eine einzelne steht nur als Hinweis da. Die Bremse (20 Sekunden je Anschluss) liegt im Cache mit einem HMAC der
IP-Adresse als Schlüssel. In der Datenbank steht nichts über die Person.

Die zwei Meldungen müssen von zwei Anschlüssen kommen, sonst könnte eine Person allein die Anzeige für alle umstellen. Dieselbe
Kante nimmt ein Anschluss deshalb vier Minuten lang nur einmal an (zweiter HMAC im Cache, aus Adresse und Kante). Bei IPv6 zählt
das /64-Netz als Anschluss, weil Geräte ihre Adresse darin frei wechseln. Preis: Zwei Leute hinter derselben Adresse (Mobilfunk
mit geteilter IPv4) können sich nicht gegenseitig bestätigen.

Sind die Zugdaten älter als zehn Minuten, wird eine Meldung gespeichert, aber keinem Zug zugeordnet: Die Verspätungen darin
können überholt sein, und der gelernte Versatz wäre um genauso viel falsch.

## Alter der Zugdaten

`fetchedAt` ist `generatedAt` aus `/api/board`, nie jünger als unsere Anfrage. `generatedAt` ist der Zeitpunkt der Antwort,
nicht der letzte Lauf des Sammlers. Ein Ausfall von Singoldtakt fällt damit auf, ein stehender Sammler nicht: Dann zeigt die
Seite alte Verspätungen ohne Hinweis. **Offen:** Dafür bräuchte `/api/board` ein Feld mit dem letzten Lauf des Sammlers.

## Zeiten als Unix-Sekunden

Anders als bei Singoldtakt (ISO 8601), weil Modell und Oberfläche mit den Zeiten nur rechnen.

## Rechte an den Zugdaten offen

Es gilt dasselbe wie für Singoldtakt: Die Anfrage an die Bahn vom 22.12.2026 zu den Nutzungsrechten an OpenBoards ist
unbeantwortet.

## Dependabot: Minor und Patch von selbst, nach 7 Tagen

Minor- und Patch-Updates merged der Job `dependabot-merge` in `ci.yml`, sobald Commitlint, Backend und Frontend grün sind.
Er hängt per `needs` an diesen Jobs und braucht deshalb keine Branch-Regel. Major-Updates bleiben offen, ebenso Updates,
deren Versionssprung Dependabot nicht einordnet.

Gegen kompromittierte Releases schlägt Dependabot eine Version erst vor, wenn sie 7 Tage alt ist (`cooldown` in
`dependabot.yml`). Für Sicherheitsupdates gilt die Wartezeit nicht, das lässt GitHub nicht einstellen: Sie kommen sofort
und werden als Minor oder Patch auch sofort gemerged.

Der Merge läuft mit dem `GITHUB_TOKEN` und löst deshalb weder CI noch Deploy auf `main` aus. Live geht ein Update mit dem
nächsten eigenen Push oder mit einem von Hand gestarteten Deploy.
