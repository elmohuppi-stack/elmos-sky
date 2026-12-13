import type { CodexEntryData } from './types';

/** what the codex can know (GDD, section 4). Phase 1b: the one chain on Mira, see insights.ts */
export const CODEX_ENTRIES: CodexEntryData[] = [
  {
    id: 'stele',
    name: 'Stele der Kartografen',
    category: 'struktur',
    text: 'Ein Block aus dunklem, fremdem Stein, glatt geschliffen und älter als alles um ihn herum. Auf der Vorderseite laufen drei leuchtende Linien in einem Punkt zusammen. Beim Scan-Puls summt die Stele kurz und tief.',
  },
  {
    id: 'kristallader',
    name: 'Kristallader',
    category: 'mineral',
    text: 'Blaue Kristalle wachsen in einer Linie aus dem Boden, wie eine Naht im Fels. Alle Spitzen neigen sich in dieselbe Richtung. Beim Scan-Puls summen sie, und nicht alle gleich: zu den Spitzen hin lauter und heller.',
  },
  {
    id: 'vermessungspunkt',
    name: 'Vermessungspunkt',
    category: 'struktur',
    text: 'Eine Kugel aus dem Stein der Stele, halb im Boden, in einem Kreis aus Platten. Sie antwortet auf den Puls mit einem Akkord. In ihre Oberfläche sind Reihen aus Strichen geschnitten: Abstände und Winkel.',
  },
  {
    id: 'steinring',
    name: 'Steinring',
    category: 'struktur',
    text: 'Aufrechte Platten aus rotbraunem Stein, zu einem Kreis gesetzt. Der Sand hat sich an einer Seite angehäuft, an der anderen ist er weggeweht. Beim Scan-Puls klingt der Ring leise nach.',
  },
  {
    id: 'sandglas',
    name: 'Sandglas',
    category: 'mineral',
    text: 'Glasige Krusten, dort wo der Sand im Blitz geschmolzen ist. Die Krusten sind dünn und hart und klingen beim Scan-Puls hell.',
  },
  {
    id: 'aschesaeule',
    name: 'Aschesäule',
    category: 'struktur',
    text: 'Eine Säule aus verbackener Asche, schwarz und löchrig, wie ein erstarrter Strom. Oben trägt sie eine Kruste aus Schwefel. Beim Scan-Puls knackt sie.',
  },
  {
    id: 'glutkristall',
    name: 'Glutkristall',
    category: 'mineral',
    text: 'Kristalle, die auch am Tag von innen glühen. Ihr Licht flackert, wenn der Scan-Puls sie trifft, und wird stärker, je näher man ihnen kommt.',
  },
  {
    id: 'frostsaeule',
    name: 'Frostsäule',
    category: 'struktur',
    text: 'Eine klare Säule aus Eis, die gerade nach oben wächst. Sie ist kälter als die Luft um sie herum, und beim Scan-Puls hallt sie tief.',
  },
  {
    id: 'eiskristall',
    name: 'Eiskristall',
    category: 'mineral',
    text: 'Ein Kristall aus Eis mit scharfen Kanten, der das Licht in Streifen zerlegt. Beim Scan-Puls singt er einen einzelnen hohen Ton.',
  },
];

export const CATEGORY_LABEL: Record<CodexEntryData['category'], string> = {
  mineral: 'Mineral', pflanze: 'Pflanze', tier: 'Tier', struktur: 'Struktur', signal: 'Signal',
};
