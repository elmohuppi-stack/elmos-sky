import type { CaveData } from '../types';

/**
 * the cave of the slice (Phase 5, Höhlen-Test): a small dome on flat ground 103 m west of the start site, its
 * opening facing the start. Its machine stands at the back of the room. Flat ground here (slope under 1 m over
 * 5 m), so the dome stands on the level; the dome, its walls and the machine are made in src/world/cave.ts.
 */
export const MIRA_CAVE: CaveData[] = [{ id: 'hoehle-1', body: 'mira', east: -100, north: 25, room: 5, machine: 3 }];
