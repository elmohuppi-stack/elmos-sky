import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { PLANETS } from '../data/planets';
import { PIP } from '../data/planets/pip';
import { MIRA_SITES } from '../data/sites/mira';
import { GENERATOR_VERSION, makeGround } from './height';
import { rng } from './noise';
import { chord, normalize } from './vec';

// Golden heights (version 2: terraces, rocky ribs, gullies, 7.12.2026; Mira unchanged in version 3, which brought
// Pip's craters; version 5 adds the Ufer on Mira, which lies outside these points; version 6 drops the shelf's edge
// by 6 m, which moves the two deep sea points here and not the land). If one of these changes, places on Mira have moved. That is only allowed together with
// a higher GENERATOR_VERSION (addresses and save games carry it) and new values here.
const GOLDEN: [number[], number][] = [
  [[1, 0, 0], 375.5185713269427],
  [[0, 1, 0], 7.484935228735199],
  [[0, 0, 1], 27.6064358404489],
  [[-1, -1, -1], 253.66521789103246],
  [[0.3, -0.8, 0.5], -41.99577169015881],
  [[-0.8272469872445737, 0.16961278997126905, -0.5356247973842684], 29.559794916825847],
  [[-0.6, 0.2, -0.7], 67.68122775361788],
  [[0.1, 0.05, -0.99], -113.1325509371083],
];

describe('Mira ground', () => {
  const g = makeGround(MIRA, MIRA_SITES);

  it('matches the golden heights of generator version 6', () => {
    expect(GENERATOR_VERSION).toBe(6);
    for (const [p, h] of GOLDEN) expect(g.height(normalize(p[0], p[1], p[2]))).toBe(h);
  });

  it('gives the same height twice and from a second instance', () => {
    const g2 = makeGround(MIRA, MIRA_SITES);
    const r = rng(5);
    for (let i = 0; i < 200; i++) {
      const d = normalize(r() - 0.5, r() - 0.5, r() - 0.5);
      expect(g2.height(d)).toBe(g.height(d));
    }
  });

  it('stays within sensible bounds', () => {
    const r = rng(6);
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 5000; i++) {
      const h = g.height(normalize(r() - 0.5, r() - 0.5, r() - 0.5));
      expect(Number.isFinite(h)).toBe(true);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
    expect(lo).toBeGreaterThan(-400);
    expect(hi).toBeLessThan(900);
    expect(hi).toBeGreaterThan(300); // there are mountains
  });

  it('levels the sites', () => {
    for (const s of MIRA_SITES) {
      const c = g.height(s.dir);
      const r = rng(7);
      for (let i = 0; i < 100; i++) {
        const d = normalize(s.dir.x + (r() - 0.5) * 1e-3, s.dir.y + (r() - 0.5) * 1e-3, s.dir.z + (r() - 0.5) * 1e-3);
        if (chord(d, s.dir, MIRA.radius) > s.flatRadius) continue;
        expect(Math.abs(g.height(d) - c)).toBeLessThan(1e-9);
      }
    }
  });

  it('puts the crash site on land, above the sea', () => {
    const start = MIRA_SITES.find((s) => s.kind === 'start')!;
    expect(g.height(start.dir)).toBeGreaterThan(20);
  });
});

describe('structure of the ground', () => {
  const g = makeGround(MIRA, MIRA_SITES);
  it('has ribs, gullies and steep spots on land, but stays mostly walkable', () => {
    const r = rng(8);
    let ribs = 0, gullies = 0, land = 0, steep = 0;
    const e = 2 / MIRA.radius;
    for (let i = 0; i < 4000; i++) {
      const d = normalize(r() - 0.5, r() - 0.5, r() - 0.5);
      const n = g.natural(d);
      if (n.h <= 2) continue;
      land++;
      if (n.rib > 0.05) ribs++;
      if (n.gully > 0.3) gullies++;
      const h2 = g.height(normalize(d.x + e, d.y, d.z));
      if (Math.abs(h2 - n.h) / 2 > 1) steep++; // steeper than 45°
    }
    expect(ribs / land).toBeGreaterThan(0.03);
    expect(gullies / land).toBeGreaterThan(0.02);
    expect(steep / land).toBeLessThan(0.12);
  });
});

// Pip's golden heights (version 3: craters, lower hills, 10.12.2026)
const PIP_GOLDEN: [number[], number][] = [
  [[1, 0, 0], 11.740698374712194],
  [[0, 1, 0], 2.7755420675284013],
  [[0, 0, 1], 7.7071011266974345],
  [[-1, -1, -1], 5.609542889455429],
  [[0.3, -0.8, 0.5], 5.00225146911913],
  [[-0.6, 0.2, -0.7], 5.535228711008482],
];

describe('Pip ground', () => {
  const g = makeGround(PIP, []);
  const smooth = makeGround({ ...PIP, terrain: { ...PIP.terrain, craters: undefined } }, []);
  /** the slope under the ship's feet: heights 4 m to either side in two directions */
  const slope = (d: { x: number; y: number; z: number }) => {
    const e = 4 / PIP.radius;
    const t1 = normalize(d.y, -d.x, 0.3), t2 = normalize(d.y * t1.z - d.z * t1.y, d.z * t1.x - d.x * t1.z, d.x * t1.y - d.y * t1.x);
    const at = (t: typeof t1, s: number) => g.height(normalize(d.x + t.x * s, d.y + t.y * s, d.z + t.z * s));
    const a = (at(t1, e) - at(t1, -e)) / 8, b = (at(t2, e) - at(t2, -e)) / 8;
    return Math.sqrt(a * a + b * b);
  };

  it('matches the golden heights of generator version 4', () => {
    for (const [p, h] of PIP_GOLDEN) expect(g.height(normalize(p[0], p[1], p[2]))).toBe(h);
  });

  it('has craters, and three quarters of it stay flat enough to land', () => {
    const r = rng(9);
    let deep = 0, flat = 0;
    const n = 3000;
    for (let i = 0; i < n; i++) {
      const d = normalize(r() - 0.5, r() - 0.5, r() - 0.5);
      if (g.height(d) - smooth.height(d) < -2) deep++;
      if (slope(d) < Math.tan((20 * Math.PI) / 180)) flat++;
    }
    expect(deep / n).toBeGreaterThan(0.08);
    expect(flat / n).toBeGreaterThan(0.75);
  });

  it('has no seams: neighbouring places a centimetre apart differ by at most a few centimetres', () => {
    const r = rng(10);
    const e = 0.02 / PIP.radius;
    for (let i = 0; i < 20000; i++) {
      const d = normalize(r() - 0.5, r() - 0.5, r() - 0.5);
      const n = normalize(d.x + e * (r() - 0.5), d.y + e * (r() - 0.5), d.z + e * (r() - 0.5));
      expect(Math.abs(g.height(d) - g.height(n))).toBeLessThan(0.05);
    }
  });
});

describe('the other planets', () => {
  for (const p of Object.values(PLANETS).filter((x) => x.id !== 'mira' && x.id !== 'pip')) {
    it(`${p.name}: finite, repeatable heights with land to walk on`, () => {
      const g = makeGround(p, []), g2 = makeGround(p, []);
      const r = rng(11);
      let land = 0;
      for (let i = 0; i < 3000; i++) {
        const d = normalize(r() - 0.5, r() - 0.5, r() - 0.5);
        const h = g.height(d);
        expect(Number.isFinite(h)).toBe(true);
        expect(g2.height(d)).toBe(h);
        if (h > (p.seaLevel ?? -Infinity)) land++;
      }
      expect(land).toBeGreaterThan(900);
    });
  }
});

describe('sea floor of Mira (generator version 4)', () => {
  const sea = MIRA.seaLevel!;
  const g = makeGround(MIRA, MIRA_SITES);
  // a fixed spread of directions, the same every run
  const dirs: ReturnType<typeof normalize>[] = [];
  let s = 12345;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  while (dirs.length < 4000) {
    const x = r(), y = r(), z = r();
    if (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 1e-3) continue;
    dirs.push(normalize(x, y, z));
  }
  const under = dirs.map((d) => ({ d, h: g.height(d) })).filter((p) => p.h < sea);

  it('there is sea floor to shape', () => {
    expect(under.length).toBeGreaterThan(500);
  });

});
