import type { FindData } from '../types';

/**
 * Finds on the planets with ground (Dorn, Esse, Glas), first version (0.1.23): two each, as markers, so that the
 * scan has something to find there. Each stands for its own codex entry (data/codex.ts). Directions are fixed
 * data; a find is only answered within the scanner's reach (60 m), so one has to walk to it.
 */
export const DORN_FINDS: FindData[] = [
  { id: 'dorn-ring', body: 'dorn', entry: 'steinring', shape: 'marker', dir: { x: 0.52, y: 0.41, z: 0.75 } },
  { id: 'dorn-glas', body: 'dorn', entry: 'sandglas', shape: 'marker', dir: { x: 0.49, y: 0.44, z: 0.76 } },
  // the heat crystal (Phase 7): lies about 8 m from the Tiefland start, so it is found there; Heizsystem on Glas needs it
  { id: 'dorn-waerme', body: 'dorn', entry: 'waermekristall', shape: 'marker', dir: { x: 0.583022447, y: 0.753028992, z: -0.305011743 } },
  // the observatory's fragment (Phase 6, GDD section 10): Dorn's signal on frequency 62, buried 60 m from the start
  // place; the receiver hears it once the observatory on Pip has named the frequency
  {
    id: 'dorn-signal', body: 'dorn', entry: 'signalfragment-dorn', shape: 'wreck', freq: 62, hidden: true, needs: 'observatorium',
    dir: { x: 0.57084794, y: 0.75818115, z: -0.31510946 },
  },
  // the shadow ruin's fragment: where the sign lies, shown once the shadow has been read there
  {
    id: 'dorn-schatten', body: 'dorn', entry: 'signalfragment-schatten', shape: 'wreck', hidden: true, needs: 'schatten',
    dir: { x: 0.57957003, y: 0.76394596, z: -0.28369905 },
  },
];

export const ESSE_FINDS: FindData[] = [
  { id: 'esse-saeule', body: 'esse', entry: 'aschesaeule', shape: 'marker', dir: { x: -0.2, y: 0.85, z: 0.48 } },
  { id: 'esse-glut', body: 'esse', entry: 'glutkristall', shape: 'marker', dir: { x: -0.23, y: 0.84, z: 0.49 } },
  { id: 'esse-kruste', body: 'esse', entry: 'schwefelkruste', shape: 'marker', dir: { x: 0.1, y: 0.9, z: -0.42 } },
];

export const GLAS_FINDS: FindData[] = [
  { id: 'glas-saeule', body: 'glas', entry: 'frostsaeule', shape: 'marker', dir: { x: 0.8, y: -0.1, z: -0.59 } },
  { id: 'glas-kristall', body: 'glas', entry: 'eiskristall', shape: 'marker', dir: { x: 0.78, y: -0.13, z: -0.61 } },
  // the side places (Phase 7): a wreck to the north-east and a stele to the south-east, a walk of a few hundred metres
  { id: 'glas-wrack', body: 'glas', entry: 'eiswrack', shape: 'wreck', dir: { x: 0.8638, y: 0.2009, z: -0.4618 } },
  { id: 'glas-stele', body: 'glas', entry: 'eisstele', shape: 'marker', dir: { x: 0.55, y: -0.35, z: -0.76 } },
  // the Glas fragment (Phase 6, the resonance field, data/puzzles.ts RESONANZ): the device's own part, buried 10 m
  // west and 4 m south of the Tiefland start, so beside the ring. Heard once the field has answered (its milestone)
  {
    id: 'glas-signal', body: 'glas', entry: 'signalfragment-glas', shape: 'wreck', freq: 81, hidden: true, needs: 'resonanz',
    dir: { x: 0.91300443, y: 0.06189693, z: -0.40322658 },
  },
];

/** the finds of each planet by its id */
export const PLANET_FINDS: Record<string, FindData[]> = { dorn: DORN_FINDS, esse: ESSE_FINDS, glas: GLAS_FINDS };
