import type { DepositData } from '../types';

/**
 * deposits on Mira for the first resources (Phase 5). Placed in metres from the start site: east and north in the
 * plane of the ground there, so they stay the same whatever the planet's size. They lie within the flat
 * 30 m round the crash site, so they stand on level ground.
 */
export const MIRA_DEPOSITS: DepositData[] = [
  { id: 'mineral-1', body: 'mira', resource: 'mineral', east: 14, north: 9 },
  { id: 'mineral-2', body: 'mira', resource: 'mineral', east: -22, north: 18 },
  { id: 'bio-1', body: 'mira', resource: 'bio', east: 26, north: -14 },
  { id: 'kristall-1', body: 'mira', resource: 'kristall', east: -12, north: -24 },
];
