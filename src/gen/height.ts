// The height of a body's ground as a pure function of the direction. The same function builds the terrain
// mesh (in the browser, later in a worker) and decides collision and placement. No three.js, no DOM.
// Changes that move places must raise GENERATOR_VERSION and update the golden tests.
import type { PlanetData, SiteData } from '../data/types';
import { fbm, mix, ridges, simplex3, smooth } from './noise';
import { chord, type Dir } from './vec';

export const GENERATOR_VERSION = 2;

export interface HeightFn {
  /** metres over the base radius in the unit direction d */
  (d: Dir): number;
}

export interface Ground {
  height: HeightFn;
  /** the natural terrain without the flattened sites, plus how much of it is mountain, for colours */
  natural(d: Dir): { h: number; land: number; mountain: number; rib: number; gully: number };
}

/** builds the ground of a planet with its sites flattened in */
export function makeGround(p: PlanetData, sites: SiteData[]): Ground {
  const s = p.seed;
  const n1 = simplex3(s + 1), n2 = simplex3(s + 2), n3 = simplex3(s + 3), n4 = simplex3(s + 4);
  const nm = simplex3(s + 5), nk = simplex3(s + 6), nw = simplex3(s + 7);
  const nr = simplex3(s + 8), nrm = simplex3(s + 9), nt = simplex3(s + 10), ng = simplex3(s + 11), nf = simplex3(s + 12);
  const T = p.terrain;
  const k = p.radius / p.refRadius;
  // the walking bumps keep their size in metres: wavelengths about 40 m and 9 m on any planet
  const fDetail = p.radius / 40, fFine = p.radius / 9;
  // rocky ribs about 220 m apart, gullies on a 600 m pattern, both scaled with the planet
  const fRib = 5000 / 220, fGully = 5000 / 600;
  const step = T.terraceStep * k;

  const natural = (d: Dir) => {
    const c = fbm(n1, d.x, d.y, d.z, 5, 0.9, 0.45) + T.landBias;
    const land = smooth(0.0, 0.2, c);
    // mountain chains follow the zero lines of a slow noise, bent by a second one; a third lets pieces
    // fade out, so they break off instead of closing into rings (the recipe from Oliversum's Grünhafen)
    const wx = d.x + 0.08 * fbm(nw, d.x, d.y, d.z, 1, 1);
    const wy = d.y + 0.08 * fbm(nw, d.y + 5, d.z, d.x, 1, 1);
    const wz = d.z + 0.08 * fbm(nw, d.z - 5, d.x, d.y, 1, 1);
    const line = Math.abs(fbm(nm, wx, wy, wz, 2, 0.6, 0.35));
    const chain = (1 - smooth(0, 0.3, line)) * smooth(-0.12, 0.18, fbm(nk, d.x, d.y, d.z, 2, 0.8)) * smooth(-0.15, 0.12, c);
    const peaks = ridges(n2, wx, wy, wz, 4, 6.0, 0.33, 0.25);
    const mountain = chain * (T.chainBase + peaks * T.peaks);
    const hills = fbm(n3, d.x, d.y, d.z, 3, 14, 0.4) * T.hills * land;
    let base = k * (c * T.continent + hills);
    // terraces in patches of higher land: flat steps joined by short risers, steep only where the land is
    const tMask = smooth(0.0, 0.3, fbm(nt, d.x, d.y, d.z, 2, 2.2)) * smooth(12 * k, 35 * k, base) * T.terraces;
    if (tMask > 0) {
      const t = base / step, fl = Math.floor(t);
      base = mix(base, (fl + smooth(0.55, 0.85, t - fl)) * step, tMask);
    }
    // rocky ribs: ridged crests in patches, only the upper part of each crest sticks out
    const ribMask = smooth(0.05, 0.35, fbm(nrm, d.x, d.y, d.z, 2, 3.0)) * land;
    const ribRaw = ribMask > 0 ? ridges(nr, wx, wy, wz, 3, fRib, 0.35, 0.05) : 0;
    const rib = Math.max(0, ribRaw - 0.6) * 2.5 * ribMask;
    // dry gullies along the zero lines of a noise, not below the sea
    const gLine = Math.abs(fbm(ng, wx, wy, wz, 3, fGully, 0.45));
    const gully = (1 - smooth(0, 0.06, gLine)) * land * smooth(4 * k, 20 * k, base);
    const detail = (fbm(n4, d.x, d.y, d.z, 2, fDetail, 0.5) * T.detail + fbm(nf, d.x, d.y, d.z, 2, fFine, 0.5) * T.detail * 0.3) * land;
    const h = base + k * (mountain + rib * T.ribs - gully * T.gully) + detail;
    return { h, land, mountain: k * mountain, rib, gully };
  };

  // each site levels the ground to its natural height at the centre
  const flat = sites.filter((x) => x.body === p.id).map((x) => ({ site: x, h: natural(x.dir).h }));

  const height: HeightFn = (d) => {
    let h = natural(d).h;
    for (const f of flat) {
      const dist = chord(d, f.site.dir, p.radius);
      if (dist >= f.site.flatRadius + f.site.blend) continue;
      h = mix(f.h, h, smooth(f.site.flatRadius, f.site.flatRadius + f.site.blend, dist));
    }
    return h;
  };

  return { height, natural };
}
