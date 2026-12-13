import type { ReactivePlantData } from '../types';

/**
 * reactive plants on Mira (Phase 5, GDD 9): three kinds, placed in metres from the start site, inside its flat 30 m.
 * The spore fungus opens when the scan pulse passes it; the spring plant bends and jumps when one comes near; the
 * signal plant turns its leaves to the cave when the ship's pulse reaches it (the slice's puzzle, data/cave/mira.ts).
 */
export const MIRA_REACTIVE: ReactivePlantData[] = [
  { id: 'sporen-1', body: 'mira', kind: 'sporenpilz', east: 12, north: -18 },
  { id: 'sporen-2', body: 'mira', kind: 'sporenpilz', east: -18, north: -20 },
  { id: 'sprung-1', body: 'mira', kind: 'sprungpflanze', east: 20, north: 22 },
  { id: 'signal-1', body: 'mira', kind: 'signalpflanze', east: -26, north: 8 },
];
