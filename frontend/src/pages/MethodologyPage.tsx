import { ExternalLink } from '../components/layout/ExternalLink';
import type { Accuracy } from '../crossing/types';
import { useForecast } from '../crossing/useForecast';
import { useTrainTypes } from '../crossing/useTrainTypes';
import { ProsePage } from './ProsePage';
import { TrainTypeTable } from './TrainTypeTable';

/** Satz zur Trefferquote. null: noch nichts geladen, failed: und der Abruf ist gescheitert */
export function accuracyText(accuracy: Accuracy | null, failed = false): string {
  if (accuracy === null) {
    return failed ? 'Die Zahl dazu ist gerade nicht zu haben.' : 'Die Zahl dazu wird geladen.';
  }
  if (accuracy.medianError === null) {
    const have = accuracy.reports === 1 ? 'ist es eine' : `sind es ${accuracy.reports}`;
    return `Dafür gibt es noch zu wenige Meldungen: Bisher ${have}, ab fünf steht hier eine Zahl.`;
  }
  const off = accuracy.medianError === 1 ? 'eine Sekunde' : `${accuracy.medianError} Sekunden`;
  return `Bei den letzten ${accuracy.reports} Meldungen lag die Prognose im Mittel (Median) ${off} neben dem gemeldeten Zeitpunkt.`;
}

export function MethodologyPage() {
  const { forecast, failed } = useForecast();
  const { trainTypes, failed: trainTypesFailed } = useTrainTypes();
  return (
    <ProsePage title="Methodik">
      <p>
        Niemand veröffentlicht, wann eine Schranke schließt. SingoldStau rechnet es aus den Abfahrtszeiten am Bahnhof
        Schwabmünchen aus.
      </p>
      <h2>Warum die Richtung zählt</h2>
      <p>
        Der Übergang an der Landsberger Straße liegt direkt südlich vom Bahnsteig. Züge nach Augsburg fahren erst über den
        Übergang und halten dann, die Schranke geht also schon vor der Abfahrt wieder auf. Züge Richtung Buchloe halten erst
        und fahren dann über den Übergang, die Schranke bleibt also den ganzen Halt über unten.
      </p>
      <h2>Die Startwerte sind geschätzt</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Nach Augsburg: zu ab 4:30 Minuten vor der Abfahrt, auf ab 1:00 Minute davor.</li>
        <li>Richtung Buchloe: zu ab 3:30 Minuten vor der Abfahrt, auf ab 30 Sekunden danach.</li>
      </ul>
      <p>
        Folgen zwei Züge so dicht aufeinander, dass die Schranke dazwischen keine Minute oben wäre, zählt das als eine
        Schließung.
      </p>
      <h2>Was die Meldungen bewirken</h2>
      <p>
        Jede Meldung „Geht gerade zu“ oder „Geht gerade auf“ wird dem passenden Zug zugeordnet, wenn einer höchstens vier
        Minuten entfernt ist. Aus den letzten 60 Meldungen je Richtung nimmt SingoldStau den mittleren Wert (Median); der
        Schätzwert zählt dabei wie fünf Meldungen. Meldungen zu Zügen ohne Live-Zeit zählen nicht mit.
      </p>
      <p>
        Auf dem eigenen Gerät gilt eine Meldung sofort. Bei allen anderen ändert sie die Anzeige erst, wenn zwei Meldungen
        von verschiedenen Internetanschlüssen dasselbe sagen. Sind die Zugdaten älter als zehn Minuten, wird eine Meldung
        keinem Zug zugeordnet und lehrt nichts.
      </p>
      <h2>Schließungen ohne Zug auf der Tafel</h2>
      <p>
        Passt zu einer Meldung kein Zug, merkt sich SingoldStau nur die Uhrzeit. Kommt das in derselben Viertelstunde an
        mindestens drei der letzten 28 Tage vor, steht diese Viertelstunde auf der Startseite unter „Vielleicht außerdem“.
        Gezählt werden Tage, nicht Meldungen. Meldungen aus Zeiten mit zu alten Zugdaten zählen nicht mit, weil dann auch ein
        bekannter Zug ohne Zuordnung bleibt.
      </p>
      <p>
        Das ist ein Hinweis und keine Prognose: Anzeige, Balken und Planer rechnen weiter nur mit den Zügen von der Tafel.
        Wochentage unterscheidet der Hinweis nicht.
      </p>
      <h2>Wie gut die Prognose trifft</h2>
      <p>
        Jede zugeordnete Meldung wird mit der Prognose verglichen, die in dem Moment galt. {accuracyText(forecast?.accuracy ?? null, failed)}
      </p>
      <p>
        Die Zahl sieht nur einen Teil der Fehler: Liegt eine Meldung mehr als vier Minuten neben jeder vorhergesagten
        Schließung, gehört sie zu keinem Zug und fehlt hier. Und wer meldet, tippt nicht auf die Sekunde.
      </p>
      <h2>RE und BRB im Vergleich</h2>
      <p>
        Die Prognose unterscheidet Zugarten bisher nicht. Ob sich das lohnen würde, zeigt die Tabelle: je Zugart der mittlere
        Wert (Median) der letzten 60 Meldungen mit Live-Zeit, ab fünf Meldungen, ohne Schätzwert. Darüber steht, womit die
        Prognose gerade rechnet.
      </p>
      <TrainTypeTable trainTypes={trainTypes} failed={trainTypesFailed} />
      <h2>Was die Prognose nicht weiß</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Güterzüge und Züge, die in Schwabmünchen nicht halten. Aus Meldungen ergibt sich höchstens ein Hinweis auf die Uhrzeit.</li>
        <li>Verspätungen der letzten rund sechs Minuten, so alt können die Zugdaten sein.</li>
        <li>Störungen an der Schranke selbst.</li>
      </ul>
      <h2>Quellen</h2>
      <p>
        Zugdaten: DB InfraGO AG, OpenBoards, über <ExternalLink href="https://www.singoldtakt.de">SingoldTakt</ExternalLink>. Lage des Übergangs und
        Durchfahrtshöhen der Unterführungen: © <ExternalLink href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</ExternalLink>.
      </p>
    </ProsePage>
  );
}
