import type { CreatureData } from '../types';

/**
 * the animals of Glas (Phase 7, ROADMAP: Glas mit Tieren): a penguin that keeps away from the walker and waddles off
 * when it comes close, an ice beetle and a seal that wander in their own pace, unafraid. Placed in metres from the first
 * spawn place, Tiefland (data/sites/planets.ts), within 30 m of it. Four kinds (the seal and the ice raven since 0.1.48; the roadmap asks for 3–4).
 * The glass crab is the crab of Mira as the network changed it (Plan 5.2): a variant, not a new kind.
 */
export const GLAS_CREATURES: CreatureData[] = [
  { id: 'krebs-glas-1', body: 'glas', kind: 'krebs', variant: 'glas', east: -4, north: 20 },
  { id: 'pinguin-1', body: 'glas', kind: 'pinguin', east: 18, north: 10 },
  { id: 'pinguin-2', body: 'glas', kind: 'pinguin', east: -20, north: -8 },
  { id: 'eiskaefer-1', body: 'glas', kind: 'eiskaefer', east: 10, north: -16 },
  { id: 'eiskaefer-2', body: 'glas', kind: 'eiskaefer', east: -12, north: 18 },
  { id: 'robbe-1', body: 'glas', kind: 'robbe', east: -20, north: -16 },
  { id: 'eisrabe-1', body: 'glas', kind: 'eisrabe', east: 22, north: -4 },
];
