import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { GENERATOR_VERSION, makeGround } from './height';
import { rng } from './noise';
import { chord, normalize } from './vec';

// Golden heights (version 2: terraces, rocky ribs, gullies, 7.12.2026). If one of these changes, places on Mira have moved. That is only allowed together with
// a higher GENERATOR_VERSION (addresses and save games carry it) and new values here.
const GOLDEN: [number[], number][] = [
  [[1, 0, 0], 375.5185713269427],
  [[0, 1, 0], 7.484935228735199],
  [[0, 0, 1], 27.6064358404489],
  [[-1, -1, -1], 253.66521789103246],
  [[0.3, -0.8, 0.5], -35.99577169015881],
  [[-0.8272469872445737, 0.16961278997126905, -0.5356247973842684], 29.559794916825847],
  [[-0.6, 0.2, -0.7], 67.68122775361788],
  [[0.1, 0.05, -0.99], -107.1325509371083],
];

describe('Mira ground', () => {
  const g = makeGround(MIRA, MIRA_SITES);

  it('matches the golden heights of generator version 2', () => {
    expect(GENERATOR_VERSION).toBe(2);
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
