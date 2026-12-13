import type { CreatureData } from '../types';

/**
 * the two animals of the slice on Mira (GDD 9): the curious visitor, who comes to a landed ship, and the crystal
 * thief, who keeps away from the walker. Placed in metres from the start site.
 */
export const MIRA_CREATURES: CreatureData[] = [
  { id: 'besucher-1', body: 'mira', kind: 'besucher', east: -30, north: -10 },
  { id: 'dieb-1', body: 'mira', kind: 'dieb', east: 18, north: 30 },
];
