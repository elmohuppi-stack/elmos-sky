import type { ReactivePlantData } from '../types';

/**
 * the reactive plants of Glas (Phase 7): ice blooms that open when the scan pulse passes them, as the desert flower
 * does on Dorn, and close again. Placed in metres from the first spawn place, Tiefland (data/sites/planets.ts).
 */
export const GLAS_REACTIVE: ReactivePlantData[] = [
  { id: 'frost-1', body: 'glas', kind: 'frostblume', east: 6, north: -14 },
  { id: 'frost-2', body: 'glas', kind: 'frostblume', east: -18, north: 6 },
  { id: 'frost-3', body: 'glas', kind: 'frostblume', east: 14, north: 22 },
];
