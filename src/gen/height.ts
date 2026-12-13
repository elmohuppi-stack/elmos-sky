// The height of a body's ground as a pure function of the direction. The same function builds the terrain
// mesh (in the browser, later in a worker) and decides collision and placement. No three.js, no DOM.
// Changes that move places must raise GENERATOR_VERSION and update the golden tests.
import type { Craters, PlanetData, Seabed, SiteData } from '../data/types';
import { fbm, hash3, mix, ridges, simplex3, smooth } from './noise';
import { chord, type Dir } from './vec';

// 6: the shelf's edge on Mira: below a wavy line at about 14 m depth the sea floor drops (Phase 5b)
// 5: start places on every body (data/sites): new flat places on Mira (Ufer) and on Pip, Dorn, Esse and Glas
export const GENERATOR_VERSION = 6;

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
  const nreef = simplex3(s + 14), ntrench = simplex3(s + 15), nedge = simplex3(s + 16);
  const T = p.terrain;
  const k = p.radius / p.refRadius;
  // the walking bumps keep their size in metres: wavelengths about 40 m and 9 m on any planet
  const fDetail = p.radius / 40, fFine = p.radius / 9;
  // rocky ribs about 220 m apart, gullies on a 600 m pattern, both scaled with the planet
  const fRib = 5000 / 220, fGully = 5000 / 600;
  const step = T.terraceStep * k;
  const craters = T.craters ? makeCraters(s + 13, T.craters, p.radius, p.refRadius) : null;

  // the sea floor (Phase 5b): depth below the surface in metres; reefs in patches of the shallows, rising to within
  // 1.5 m of the surface and no higher; trenches along a line of noise, cut into the deep; the shelf's edge: where
  // the depth passes a wavy line at about 14 m, the floor drops by sb.edge within 3 m of depth
  const seabed = (h: number, d: Dir, sea: number, sb: Seabed) => {
    const depth = sea - h;
    if (depth <= 0) return h;
    const shelf = 14 + 5 * fbm(nedge, d.x, d.y, d.z, 2, 2);
    const drop = smooth(shelf, shelf + 3, depth) * (sb.edge ?? 0);
    const patch = smooth(0.1, 0.4, fbm(nreef, d.x, d.y, d.z, 2, 2.5));
    const band = smooth(1.5, 5, depth) * (1 - smooth(10, 22, depth));
    const reef = patch * band * sb.reef;
    const wx = d.x + 0.05 * fbm(nreef, d.y + 3, d.z, d.x, 1, 1);
    const line = Math.abs(fbm(ntrench, wx, d.y, d.z, 2, 1.1, 0.4));
    const trench = (1 - smooth(0, 0.05, line)) * smooth(12, 30, depth) * sb.trench;
    // a reef lifts the floor but never above 1.5 m under the surface, and never lowers a shallow place
    const up = h + Math.min(reef, Math.max(0, sea - 1.5 - h));
    return up - trench - drop;
  };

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
    let h = base + k * (mountain + rib * T.ribs - gully * T.gully) + detail;
    if (craters) h += craters(d);
    if (T.seabed && p.seaLevel !== null) h = seabed(h, d, p.seaLevel, T.seabed);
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

// a crater's radius is at most this share of its cell; with the centre at most SHELL off the sphere it then
// lies within one cell of any place it reaches, so 3 × 3 × 3 cells are enough and nothing is cut off
const CELL_SHARE = 0.45, SHELL = 0.25, RIM_OUT = 1.6;

/** craters in layers: per layer a 3D grid of cells on the unit sphere, at most one crater per cell, its centre
 * pulled onto the sphere. Bowl with a flat floor inside, a raised rim that runs out at 1.6 radii. Metres. */
function makeCraters(seed: number, c: Craters, radius: number, refRadius: number): (d: Dir) => number {
  const layers = c.sizes.map((size, n) => ({ f: (CELL_SHARE * refRadius) / size, share: c.share[n] ?? 0, seed: seed + n * 101 }));
  return (d) => {
    let sum = 0;
    for (const L of layers) {
      const f = L.f, x = d.x * f, y = d.y * f, z = d.z * f;
      const ci = Math.floor(x), cj = Math.floor(y), ck = Math.floor(z);
      for (let i = ci - 1; i <= ci + 1; i++) {
        for (let j = cj - 1; j <= cj + 1; j++) {
          for (let k = ck - 1; k <= ck + 1; k++) {
            if (hash3(L.seed, i, j, k, 0) >= L.share) continue;
            let cx = i + hash3(L.seed, i, j, k, 1), cy = j + hash3(L.seed, i, j, k, 2), cz = k + hash3(L.seed, i, j, k, 3);
            const len = Math.sqrt(cx * cx + cy * cy + cz * cz);
            if (Math.abs(len - f) > SHELL) continue;
            cx *= f / len;
            cy *= f / len;
            cz *= f / len;
            const rad = CELL_SHARE * (0.35 + 0.65 * hash3(L.seed, i, j, k, 4));
            const dx = x - cx, dy = y - cy, dz = z - cz;
            const r = Math.sqrt(dx * dx + dy * dy + dz * dz) / rad;
            if (r >= RIM_OUT) continue;
            const depth = c.depth * (rad * radius) / f, rim = depth * 0.3;
            sum += r < 1 ? Math.max(-0.75, r * r - 1) * depth + rim * r * r * r * r : rim * (1 - smooth(1, RIM_OUT, r));
          }
        }
      }
    }
    return sum;
  };
}
