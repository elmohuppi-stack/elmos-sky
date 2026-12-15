// The logbook's help (TAB, "Wie geht das?"): short, concrete tips for the things the player does in the game. The
// goal is not here: it is the first open question of the codex (systems/codex.ts). Plain German, no forms of address.

export interface Tip {
  title: string;
  text: string;
}

export const LOGBOOK_TIPS: Tip[] = [
  { title: 'Scannen', text: 'F sendet einen Scan-Puls. Was er trifft, wird markiert, und die Markierung nennt die Art des Fundes.' },
  { title: 'Analysieren', text: 'Aus der Nähe auf das Ziel schauen und E halten, etwa drei Sekunden. Danach steht es im Codex.' },
  { title: 'Foto', text: 'R macht ein Foto des bekannten Fundes im Bild. Am besten aus 4 bis 25 m und mit dem Fund in der Mitte. Unter 5 m analysiert R einen unbekannten Fund zugleich.' },
  { title: 'Sammeln', text: 'Mit dem Werkzeug in der Hand auf ein Vorkommen zielen, bis zu 30 m weit, und B halten: Der Strahl baut es in etwa zwei Sekunden ab und gibt Mineralien und Bioproben zu zweit, einen Energiekristall einzeln. Danach wächst es nach einer halben Minute wieder nach.' },
  { title: 'Inventar', text: 'K öffnet das Inventar im Menü: drei Zähler für Mineralien, Bioproben und Energiekristalle, dazu die Fundstücke aus dem Codex.' },
  { title: 'Fernrohr', text: 'Im Schiff hält man Y: Das Bild zoomt auf die Ferne, bis man es loslässt.' },
  { title: 'Postkarte', text: 'Hat ein Fund im Codex ein Foto, speichert „Postkarte speichern“ es mit Ortsadresse und Datum als Bild.' },
  { title: 'Triebwerk', text: 'Das Schiff startet erst mit dem Triebwerk. Es kostet 6 Mineralien und 2 Energiekristalle. Die Forschungsstation (I) im gelandeten Schiff baut es.' },
  { title: 'Tauchen', text: 'C taucht, Leertaste steigt. Ohne Gerät reicht die Luft 15 s. Tauchgerät I und II an der Forschungsstation verlängern sie auf 60 s und 150 s.' },
  { title: 'Ziel und Karte', text: 'T wählt ein Ziel. M zeigt die Karte des Planeten mit Orten, Vorkommen und Funden, O die Systemkarte. Beim Pulsantrieb (Shift) fliegt das Schiff zum gewählten Ziel.' },
  { title: 'Jetpack', text: 'In der Luft Leertaste halten gibt einen kurzen Schub. Der Tank lädt am Boden wieder auf.' },
  { title: 'Notruf', text: 'N zweimal drücken bringt Schiff und Figur zurück zur Absturzstelle. Nichts geht dabei verloren.' },
];
