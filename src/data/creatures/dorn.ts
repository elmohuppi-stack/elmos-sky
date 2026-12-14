import type { CreatureData } from '../types';

/**
 * the animals of Dorn (Phase 6, ROADMAP: Dorn mit Pflanzen und Tieren): a lizard that keeps away from the walker and runs
 * when it comes close (the thief's kind of behaviour), and a sand beetle that wanders slowly at its own pace, unafraid.
 * Placed in metres from the first spawn place, Tiefland (data/sites/planets.ts), within 30 m of it.
 */
export const DORN_CREATURES: CreatureData[] = [
  { id: 'echse-1', body: 'dorn', kind: 'echse', east: -22, north: 14 },
  { id: 'echse-2', body: 'dorn', kind: 'echse', east: 20, north: -12 },
  { id: 'skarabaeus-1', body: 'dorn', kind: 'skarabaeus', east: 12, north: -6 },
  { id: 'skarabaeus-2', body: 'dorn', kind: 'skarabaeus', east: -14, north: -22 },
];
