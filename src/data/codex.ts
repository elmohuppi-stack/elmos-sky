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
];

export const CATEGORY_LABEL: Record<CodexEntryData['category'], string> = {
  mineral: 'Mineral', pflanze: 'Pflanze', tier: 'Tier', struktur: 'Struktur', signal: 'Signal',
};
