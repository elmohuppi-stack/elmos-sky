import { describe, expect, it } from 'vitest';
import { PLANETS } from '../planets';
import { makeGround } from '../../gen/height';
import { chord, normalize } from '../../gen/vec';
import { rng } from '../../gen/noise';
import { SITES, START_PLACES } from './index';

describe('start places', () => {
  it('gives every body at least one, and Mira starts at the crash site', () => {
    for (const id of Object.keys(PLANETS)) {
      expect(START_PLACES.some((s) => s.body === id), id).toBe(true);
    }
    expect(START_PLACES[0].id).toBe('absturzstelle');
  });

  it('has one crash site only, and every place belongs to a body that exists', () => {
    expect(START_PLACES.filter((s) => s.kind === 'start')).toHaveLength(1);
    for (const s of START_PLACES) expect(PLANETS[s.body], s.id).toBeDefined();
  });

  it('levels every place on its body, above the sea', () => {
    for (const s of START_PLACES) {
      const p = PLANETS[s.body];
      const g = makeGround(p, SITES[s.body]);
      const c = g.height(s.dir);
      if (p.seaLevel !== null) expect(c, s.id).toBeGreaterThan(p.seaLevel + 2);
      const r = rng(7);
      for (let i = 0; i < 60; i++) {
        const d = normalize(s.dir.x + (r() - 0.5) * 1e-3, s.dir.y + (r() - 0.5) * 1e-3, s.dir.z + (r() - 0.5) * 1e-3);
        if (chord(d, s.dir, p.radius) > s.flatRadius) continue;
        expect(Math.abs(g.height(d) - c), s.id).toBeLessThan(1e-9);
      }
    }
  });

  it('keeps the places of one body apart', () => {
    for (const id of Object.keys(SITES)) {
      const here = START_PLACES.filter((s) => s.body === id);
      for (let i = 0; i < here.length; i++) {
        for (let j = i + 1; j < here.length; j++) {
          expect(chord(here[i].dir, here[j].dir, PLANETS[id].radius), `${here[i].id}-${here[j].id}`).toBeGreaterThan(100);
        }
      }
    }
  });
});
