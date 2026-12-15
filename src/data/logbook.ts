// The help of the menu's help tab: short, concrete tips for the things the player does in the game, in groups. The
// goal is not here: it is the first open question of the codex (systems/codex.ts). Plain German, no forms of address.

export interface Tip {
  title: string;
  text: string;
}

export interface TipGroup {
  title: string;
  tips: Tip[];
}

export const LOGBOOK_GROUPS: TipGroup[] = [
  {
    title: 'Finden',
    tips: [
      { title: 'Scannen', text: 'F sendet einen Scan-Puls. Was er trifft, wird markiert; die Markierung nennt die Art des Fundes.' },
      { title: 'Analysieren', text: 'Aus der Nähe anvisieren und E halten, etwa drei Sekunden. Danach steht es im Codex.' },
      { title: 'Foto', text: 'R fotografiert einen bekannten Fund: am besten aus 4 bis 25 m, mit dem Fund in der Mitte. Unter 5 m analysiert R zugleich einen unbekannten Fund.' },
    ],
  },
  {
    title: 'Sammeln',
    tips: [
      { title: 'Abbauen', text: 'Mit dem Werkzeug in der Hand auf ein Vorkommen zielen (bis 30 m) und B halten. Nach etwa zwei Sekunden kommen Mineralien und Bioproben zu zweit, Energiekristalle einzeln. Danach wächst das Vorkommen nach einer halben Minute nach.' },
      { title: 'Inventar', text: 'Was du gesammelt hast, zeigt der Reiter Inventar (K).' },
    ],
  },
  {
    title: 'Unterwegs',
    tips: [
      { title: 'Ziel und Karte', text: 'T wählt ein Ziel. M zeigt die Planetenkarte, O die Systemkarte. Mit Shift fliegt das Schiff zum Ziel.' },
      { title: 'Jetpack', text: 'In der Luft Leertaste halten gibt einen kurzen Schub. Der Tank lädt am Boden wieder auf.' },
      { title: 'Tauchen', text: 'C taucht, Leertaste steigt. Ohne Gerät reicht die Luft 15 s; Tauchgeräte an der Forschungsstation verlängern sie.' },
      { title: 'Notruf', text: 'N zweimal drücken bringt Schiff und Figur zur Absturzstelle zurück. Nichts geht verloren.' },
    ],
  },
  {
    title: 'Schiff',
    tips: [
      { title: 'Triebwerk', text: 'Das Schiff startet erst mit dem Triebwerk: 6 Mineralien und 2 Energiekristalle. Die Forschungsstation (I) im gelandeten Schiff baut es.' },
      { title: 'Fernrohr', text: 'Im Schiff Y halten: das Bild zoomt auf die Ferne, bis man es loslässt.' },
    ],
  },
  {
    title: 'Codex',
    tips: [
      { title: 'Postkarte', text: 'Hat ein Fund im Codex ein Foto, speichert „Postkarte speichern“ es mit Ort und Datum als Bild.' },
    ],
  },
];
