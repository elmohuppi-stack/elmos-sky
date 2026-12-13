// The three resources (GDD, section 6): what lies in the ground and is mined with the tool. Their names and
// colours are data; the inventory (src/systems/inventory.ts) and the deposits in the world (src/world/deposits.ts)
// only refer to the ids.

export type ResourceId = 'mineral' | 'bio' | 'kristall';

export interface ResourceData {
  id: ResourceId;
  /** name in the singular, for messages ("+1 Mineral") and in the plural, for lists */
  name: string;
  plural: string;
  /** what the player learns from it, one sentence */
  description: string;
  /** the colour of the deposit's own mesh */
  color: number;
}

export const RESOURCES: readonly ResourceData[] = [
  {
    id: 'mineral', name: 'Mineral', plural: 'Mineralien',
    description: 'Gestein mit Adern, aus dem sich Metall und Bauteile gewinnen lassen.',
    color: 0x9c8f7a,
  },
  {
    id: 'bio', name: 'Bioprobe', plural: 'Bioproben',
    description: 'Ein Stück lebendes Gewebe in einer Hülle. Für die Forschung im Schiff.',
    color: 0x6fbf5a,
  },
  {
    id: 'kristall', name: 'Energiekristall', plural: 'Energiekristalle',
    description: 'Ein Kristall, der Licht speichert. Er gibt Anlagen Strom.',
    color: 0x8ff0ff,
  },
];

export const resource = (id: ResourceId): ResourceData => RESOURCES.find((r) => r.id === id)!;
