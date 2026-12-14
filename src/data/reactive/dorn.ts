import type { ReactivePlantData } from '../types';

/**
 * the reactive plants of Dorn (Phase 6): desert flowers that open when the scan pulse passes them, as the spore fungus
 * does on Mira, and close again. Placed in metres from the first spawn place, Tiefland (data/sites/planets.ts).
 */
export const DORN_REACTIVE: ReactivePlantData[] = [
  { id: 'blume-1', body: 'dorn', kind: 'wuestenblume', east: 8, north: 16 },
  { id: 'blume-2', body: 'dorn', kind: 'wuestenblume', east: -16, north: -10 },
];
