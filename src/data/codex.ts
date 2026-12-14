import type { CodexEntryData } from './types';

/** what the codex can know (GDD, section 4). Phase 1b: the one chain on Mira, see insights.ts */
export const CODEX_ENTRIES: CodexEntryData[] = [
  {
    id: 'stele',
    name: 'Stele der Kartografen',
    category: 'struktur',
    text: 'Ein Block aus dunklem, fremdem Stein, glatt geschliffen und älter als alles um ihn herum. Auf der Vorderseite laufen drei leuchtende Linien in einem Punkt zusammen. Beim Scan-Puls summt die Stele kurz und tief.',
    photoText: 'Auf dem Foto sind die drei Linien klar zu sehen, und man erkennt, dass sie auf einen Punkt zulaufen.',
  },
  {
    id: 'kristallader',
    name: 'Kristallader',
    category: 'mineral',
    text: 'Blaue Kristalle wachsen in einer Linie aus dem Boden, wie eine Naht im Fels. Alle Spitzen neigen sich in dieselbe Richtung. Beim Scan-Puls summen sie, und nicht alle gleich: zu den Spitzen hin lauter und heller.',
    photoText: 'Auf dem Foto neigen alle Spitzen in dieselbe Richtung, und das ist gut zu erkennen.',
  },
  {
    id: 'vermessungspunkt',
    name: 'Vermessungspunkt',
    category: 'struktur',
    text: 'Eine Kugel aus dem Stein der Stele, halb im Boden, in einem Kreis aus Platten. Sie antwortet auf den Puls mit einem Akkord. In ihre Oberfläche sind Reihen aus Strichen geschnitten: Abstände und Winkel.',
    photoText: 'Auf dem Foto liegen die Striche in Reihen, und die Kugel steht im Kreis aus Platten.',
  },
  {
    id: 'steinring',
    name: 'Steinring',
    category: 'struktur',
    text: 'Aufrechte Platten aus rotbraunem Stein, zu einem Kreis gesetzt. Der Sand hat sich an einer Seite angehäuft, an der anderen ist er weggeweht. Beim Scan-Puls klingt der Ring leise nach.',
    photoText: 'Auf dem Foto sieht man, dass der Sand an einer Seite des Rings liegt und an der anderen fehlt.',
  },
  {
    id: 'sandglas',
    name: 'Sandglas',
    category: 'mineral',
    text: 'Glasige Krusten, dort wo der Sand im Blitz geschmolzen ist. Die Krusten sind dünn und hart und klingen beim Scan-Puls hell.',
    photoText: 'Auf dem Foto zeigen sich die glasigen Krusten als helle Flecken im Sand.',
  },
  {
    id: 'aschesaeule',
    name: 'Aschesäule',
    category: 'struktur',
    text: 'Eine Säule aus verbackener Asche, schwarz und löchrig, wie ein erstarrter Strom. Oben trägt sie eine Kruste aus Schwefel. Beim Scan-Puls knackt sie.',
    photoText: 'Auf dem Foto erkennt man die Löcher in der Asche und die gelbe Kruste oben.',
  },
  {
    id: 'glutkristall',
    name: 'Glutkristall',
    category: 'mineral',
    text: 'Kristalle, die auch am Tag von innen glühen. Ihr Licht flackert, wenn der Scan-Puls sie trifft, und wird stärker, je näher man ihnen kommt.',
    photoText: 'Auf dem Foto leuchten die Kristalle im Schatten stärker als im Licht.',
  },
  {
    id: 'frostsaeule',
    name: 'Frostsäule',
    category: 'struktur',
    text: 'Eine klare Säule aus Eis, die gerade nach oben wächst. Sie ist kälter als die Luft um sie herum, und beim Scan-Puls hallt sie tief.',
    photoText: 'Auf dem Foto sieht man, dass die Säule klar ist und das Licht durch sie hindurchbricht.',
  },
  {
    id: 'eiskristall',
    name: 'Eiskristall',
    category: 'mineral',
    text: 'Ein Kristall aus Eis mit scharfen Kanten, der das Licht in Streifen zerlegt. Beim Scan-Puls singt er einen einzelnen hohen Ton.',
    photoText: 'Auf dem Foto zerlegt der Kristall das Licht in Streifen.',
  },
  {
    id: 'schwefelkruste',
    name: 'Schwefelkruste',
    category: 'mineral',
    text: 'Eine gelbe, brüchige Kruste auf dunklem Stein, dort, wo Dämpfe aus einer Spalte aufsteigen. Sie riecht scharf, wenn man sie berührt, und klingt beim Scan-Puls dumpf.',
    photoText: 'Auf dem Foto ist die gelbe Kruste auf dem dunklen Stein gut zu sehen.',
  },
  {
    id: 'tiefenmarke',
    name: 'Tiefenmarke',
    category: 'struktur',
    text: 'Eine Platte aus dem Stein der Stele, auf dem Grund eines Grabens unter dem Meer. Ihre Striche zeigen in drei Richtungen: eine zum Vermessungspunkt an Land, zwei ins flache Meer. Das Wasser hat die Ränder rund geschliffen.',
    photoText: 'Auf dem Foto liegt die Platte im blauen Licht, und die Striche sind trotz des Wassers gut zu lesen.',
  },
  {
    id: 'felsbogen',
    name: 'Felsbogen',
    category: 'struktur',
    text: 'Ein Bogen aus Stein im flachen Meer, zwei Pfeiler und ein Querstück. Das Wasser hat ihn nicht geformt: Seine Kanten sind zu regelmäßig. Oben sitzt ein Kristall, der schwach leuchtet.',
    photoText: 'Auf dem Foto steht der Bogen im Blau des Meeres, und der Kristall oben gibt ein kleines Licht.',
  },
  {
    id: 'riff',
    name: 'Riff',
    category: 'struktur',
    text: 'Ein Riff aus Stein und Korallen, dicht unter der Oberfläche. Zwischen den Brocken glüht ein Stück Kristall, schwach und ruhig. Es liegt auf einer der Linien der Tiefenmarke.',
    photoText: 'Auf dem Foto brechen die Brocken das Licht von oben, und das Kristallstück glüht unter Wasser.',
  },
  {
    id: 'signalfragment',
    name: 'Signalfragment',
    category: 'signal',
    text: 'Ein Bruchstück aus dem Gehäuse eines fremden Geräts, halb im Sand vergraben. Eine Platine darin summt auf einer einzigen Frequenz, und der Ton wird klar, wenn man sie trifft. Wer den Empfänger im Schiff auf sie stimmt, kann sie aus der Luft finden.',
    photoText: 'Auf dem Foto liegt das Bruchstück schräg im Sand, und die Platine glüht schwach.',
  },
];

export const CATEGORY_LABEL: Record<CodexEntryData['category'], string> = {
  mineral: 'Mineral', pflanze: 'Pflanze', tier: 'Tier', struktur: 'Struktur', signal: 'Signal',
};
