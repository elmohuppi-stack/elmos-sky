// Ground colours from the planet's palette: sea floor, a beach of changing width, grass in patches, deep
// green where it is wet and yellow where it is dry (the moisture of biome.ts, which the plants follow too),
// bare earth on medium slopes, rock on steep ones and high up, snow above the snow line.
// Presentation only; it does not need to be deterministic.
import type { PlanetData } from '../data/types';
import { fbm, simplex3, smooth } from '../gen/noise';
import { beachWidth, dryness, lushness, moisture } from './biome';
import type { Dir } from '../gen/vec';
import type { RGB } from '../terrain/chunkData';

const hex = (h: number): RGB => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const lerp = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (a: RGB, f: number): RGB => [a[0] * f, a[1] * f, a[2] * f];

export function groundColor(p: PlanetData): (d: Dir, h: number, slope: number) => RGB {
  const P = p.palette;
  const k = p.radius / p.refRadius;
  // without a sea (Pip) heights count from the base radius, and there is no sea floor and no beach
  const wet = p.seaLevel !== null;
  const sea = p.seaLevel ?? 0;
  const nv = simplex3(p.seed + 101), nfine = simplex3(p.seed + 103);
  const moist = moisture(p), beach = beachWidth(p);
  const fFine = p.radius / 6;
  const c = {
    floor: hex(P.seaFloor), beach: hex(P.beach), grass: hex(P.grass), meadow: hex(P.meadow), rock: hex(P.rock),
    dirt: hex(P.dirt), dry: hex(P.dryGrass), snow: hex(P.snow),
  };
  return (d, h, slope) => {
    const hs = h - sea;
    if (wet && hs < -0.5) return lerp(c.floor, c.beach, smooth(-40, -1, hs));
    // patches of darker meadow, so distances can be read on open land; over them the biomes
    const v = fbm(nv, d.x, d.y, d.z, 3, 22);
    const m = moist(d, hs);
    // a fine speckle of a few metres, so the ground near the feet is not one flat colour
    const fine = fbm(nfine, d.x, d.y, d.z, 2, fFine);
    let col = lerp(c.grass, c.meadow, smooth(-0.1, 0.35, v));
    col = lerp(col, shade(c.meadow, 0.88), lushness(m) * 0.8);
    col = lerp(col, c.dry, dryness(m) * 0.9);
    col = shade(col, 1 + fine * 0.09);
    if (wet) {
      const bw = beach(d);
      col = lerp(c.beach, col, smooth(bw, bw + 2.5, hs));
    }
    // bare earth where it gets steeper, rock where it is steep, more rock higher up
    col = lerp(col, c.dirt, smooth(0.1, 0.2, slope) * 0.85);
    const rock = shade(c.rock, 0.9 + fine * 0.15 + v * 0.08);
    col = lerp(col, rock, Math.max(smooth(0.2, 0.32, slope), smooth(220 * k, 380 * k, hs) * 0.85));
    col = lerp(col, c.snow, smooth(P.snowLine * k, P.snowLine * k + 40 * k, hs + v * 30 * k) * (1 - smooth(0.45, 0.6, slope)));
    return col;
  };
}
