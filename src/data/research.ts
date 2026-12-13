// Blueprints of the research station in the ship (GDD, section 6; Phase 5): what can be built, what it costs in
// resources and what it does. The station pays directly from the inventory; nothing is crafted in a menu.
import type { ResourceId } from './resources';

export interface Blueprint {
  id: string;
  name: string;
  /** what it does, one or two sentences */
  text: string;
  /** what it costs, per resource */
  cost: Partial<Record<ResourceId, number>>;
}

export const BLUEPRINTS: readonly Blueprint[] = [
  {
    id: 'triebwerk',
    name: 'Triebwerk reparieren',
    text: 'Das Schiff ist beim Absturz beschädigt. Es startet erst, wenn das Triebwerk läuft.',
    cost: { mineral: 6, kristall: 2 },
  },
  {
    id: 'scanner-reichweite',
    name: 'Scanner-Reichweite',
    text: 'Der Scan-Puls läuft die halbe Strecke weiter, bis 90 m.',
    cost: { mineral: 4, kristall: 3 },
  },
];

export const blueprint = (id: string): Blueprint | undefined => BLUEPRINTS.find((b) => b.id === id);

/** milestones: things the player gets to, with no cost (the cave's machine is on) */
export const MILESTONES: readonly string[] = ['maschine'];
