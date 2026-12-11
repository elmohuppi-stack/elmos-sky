// Biomes from height and moisture (ROADMAP, phase 3): one moisture field per planet that the ground's colours
// (palette.ts, also in the terrain workers) and the plants (world/scatter.ts) both read, so forests stand on
// lush green and the umbrella trees of the dry savanna on yellow grass. Presentation only: it does not need
// to be bit-exact across browsers, and nothing walks or lands differently because of it.
import type { PlanetData } from '../data/types';
import { fbm, simplex3, smooth } from '../gen/noise';
import type { Dir } from '../gen/vec';

/**
 * moisture 0 (dry) .. 1 (wet) at direction d, hs metres over the sea: large wet and dry regions of about a
 * kilometre, wetter low down and near the sea, drier higher up
 */
export function moisture(p: PlanetData): (d: Dir, hs: number) => number {
  const nm = simplex3(p.seed + 102);
  const k = p.radius / p.refRadius;
  const wet = p.seaLevel !== null;
  return (d, hs) => {
    let m = 0.5 + 0.75 * fbm(nm, d.x, d.y, d.z, 3, 5);
    if (wet) m += 0.25 * (1 - smooth(0, 50 * k, hs));
    m -= 0.3 * smooth(140 * k, 320 * k, hs);
    return Math.min(1, Math.max(0, m));
  };
}

/** width of the beach over the sea, metres: it varies along the coast, from a strip to a wide sand bank */
export function beachWidth(p: PlanetData): (d: Dir) => number {
  const nb = simplex3(p.seed + 104);
  return (d) => 1.5 + 4 * smooth(-0.3, 0.5, fbm(nb, d.x, d.y, d.z, 2, 14));
}

/** how wet counts as lush, how dry as savanna: the palette and the plants use the same edges */
export const WET = { lush: [0.58, 0.8], dry: [0.42, 0.2] } as const;
/** 0..1: how lush (forest), and how dry (savanna) a moisture is */
export const lushness = (m: number) => smooth(WET.lush[0], WET.lush[1], m);
export const dryness = (m: number) => smooth(WET.dry[0], WET.dry[1], m);

export type BiomeId = 'meer' | 'strand' | 'wald' | 'wiese' | 'savanne' | 'fels' | 'schnee';
export const BIOME_NAME: Record<BiomeId, string> = {
  meer: 'Meer', strand: 'Strand', wald: 'feucht, Wald', wiese: 'Wiese', savanne: 'trocken, Savanne', fels: 'Fels', schnee: 'Schnee',
};

/** the biome that dominates a place, for figures (the colours blend between them) */
export function classify(p: PlanetData): (d: Dir, h: number, slope: number) => BiomeId {
  const moist = moisture(p), beach = beachWidth(p), k = p.radius / p.refRadius;
  const wet = p.seaLevel !== null, sea = p.seaLevel ?? 0;
  return (d, h, slope) => {
    const hs = h - sea;
    if (wet && hs < 0) return 'meer';
    if (hs > p.palette.snowLine * k + 20 * k && slope < 0.5) return 'schnee';
    if (slope > 0.26 || hs > 300 * k) return 'fels';
    if (wet && hs < beach(d)) return 'strand';
    const m = moist(d, hs);
    return lushness(m) > 0.5 ? 'wald' : dryness(m) > 0.5 ? 'savanne' : 'wiese';
  };
}
