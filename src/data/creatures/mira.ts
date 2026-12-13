import type { CreatureData } from '../types';

/**
 * the two animals of the slice on Mira (GDD 9): the curious visitor, who comes to a landed ship, and the crystal
 * thief, who keeps away from the walker. Placed in metres from the start site.
 */
export const MIRA_CREATURES: CreatureData[] = [
  { id: 'besucher-1', body: 'mira', kind: 'besucher', east: -30, north: -10 },
  { id: 'dieb-1', body: 'mira', kind: 'dieb', east: 18, north: 30 },
  // a crab on the sea floor, about 22 m down (Phase 5b): it keeps away from the diver
  { id: 'krebs-1', body: 'mira', kind: 'krebs', east: 340, north: 380 },
  // a snail on the sea floor, a little way from the crab (Phase 5b): it wanders slowly and keeps no distance
  { id: 'schnecke-1', body: 'mira', kind: 'schnecke', east: 352, north: 364 },
];
