import { ExternalLink } from '../components/layout/ExternalLink';
import { ProsePage } from './ProsePage';

export function MethodologyPage() {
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
      <h2>Was die Prognose nicht weiß</h2>
      <ul className="list-disc space-y-1 pl-6">
        <li>Güterzüge und Züge, die in Schwabmünchen nicht halten.</li>
        <li>Züge, die in Schwabmünchen enden: Die Tafel zeigt nur Abfahrten.</li>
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
