import type { DepositData } from '../types';

/**
 * deposits on Glas (Phase 7): the same kind of lumps, pods and crystals as on Mira, placed in metres from the first
 * spawn place, Tiefland, within 15 m of it, so they stand on the level ground there (flatRadius 20 m).
 */
export const GLAS_DEPOSITS: DepositData[] = [
  { id: 'glas-mineral-1', body: 'glas', resource: 'mineral', east: 10, north: 4 },
  { id: 'glas-mineral-2', body: 'glas', resource: 'mineral', east: 12, north: -6 },
  { id: 'glas-bio-1', body: 'glas', resource: 'bio', east: -4, north: -8 },
  { id: 'glas-kristall-1', body: 'glas', resource: 'kristall', east: -6, north: 12 },
];
