import type { FindData } from '../types';

/**
 * Finds on the planets with ground (Dorn, Esse, Glas), first version (0.1.23): two each, as markers, so that the
 * scan has something to find there. Each stands for its own codex entry (data/codex.ts). Directions are fixed
 * data; a find is only answered within the scanner's reach (60 m), so one has to walk to it.
 */
export const DORN_FINDS: FindData[] = [
  { id: 'dorn-ring', body: 'dorn', entry: 'steinring', shape: 'marker', dir: { x: 0.52, y: 0.41, z: 0.75 } },
  { id: 'dorn-glas', body: 'dorn', entry: 'sandglas', shape: 'marker', dir: { x: 0.49, y: 0.44, z: 0.76 } },
];

export const ESSE_FINDS: FindData[] = [
  { id: 'esse-saeule', body: 'esse', entry: 'aschesaeule', shape: 'marker', dir: { x: -0.2, y: 0.85, z: 0.48 } },
  { id: 'esse-glut', body: 'esse', entry: 'glutkristall', shape: 'marker', dir: { x: -0.23, y: 0.84, z: 0.49 } },
  { id: 'esse-kruste', body: 'esse', entry: 'schwefelkruste', shape: 'marker', dir: { x: 0.1, y: 0.9, z: -0.42 } },
];

export const GLAS_FINDS: FindData[] = [
  { id: 'glas-saeule', body: 'glas', entry: 'frostsaeule', shape: 'marker', dir: { x: 0.8, y: -0.1, z: -0.59 } },
  { id: 'glas-kristall', body: 'glas', entry: 'eiskristall', shape: 'marker', dir: { x: 0.78, y: -0.13, z: -0.61 } },
];

/** the finds of each planet by its id */
export const PLANET_FINDS: Record<string, FindData[]> = { dorn: DORN_FINDS, esse: ESSE_FINDS, glas: GLAS_FINDS };
