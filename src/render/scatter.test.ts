import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { PIP } from '../data/planets/pip';
import { airOf, exposed, scatter, type V3 } from './scatter';

const air = airOf(MIRA)!;
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** standing on the ground at the north pole, 2 m up */
const ground: V3 = [0, air.ground + 2, 0];
const up: V3 = [0, 1, 0];
/** the sun at an elevation over the horizon (deg), towards +x */
const sunAt = (deg: number): V3 => norm([Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180), 0]);
const seen = (o: V3, d: V3, sun: V3) => exposed(air, scatter(air, o, norm(d), sun).light);

describe('light scattered in the air', () => {
  it('airless bodies have none', () => {
    expect(airOf(PIP)).toBeNull();
  });

  it('at noon the sky straight up is blue, about the colour Mira had before', () => {
    const [r, g, b] = seen(ground, up, sunAt(70));
    expect(b).toBeGreaterThan(g);
    expect(g).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(0.35);
    expect(b).toBeLessThan(0.95);
  });

  it('with the sun low, the horizon towards it glows red and orange, the one away from it does not', () => {
    const sun = sunAt(1);
    const towards = seen(ground, [1, 0.03, 0], sun), away = seen(ground, [-1, 0.03, 0], sun);
    expect(towards[0]).toBeGreaterThan(towards[2]);
    expect(towards[0]).toBeGreaterThan(away[0]);
  });

  it('on the night side the sky is dark; just after sunset the upper air still glows a little', () => {
    const [r, g, b] = seen(ground, up, sunAt(-30));
    expect(Math.max(r, g, b)).toBeLessThan(0.02);
    const dusk = seen(ground, up, sunAt(-3)), noon = seen(ground, up, sunAt(70));
    expect(dusk[2]).toBeGreaterThan(0.02);
    expect(dusk[2]).toBeLessThan(noon[2] * 0.6);
  });

  it('the sunlight on the ground turns warm when the sun is low', () => {
    const low = scatter(air, ground, sunAt(1), sunAt(1)).through, high = scatter(air, ground, sunAt(60), sunAt(60)).through;
    expect(low[2] / low[0]).toBeLessThan(high[2] / high[0] - 0.2);
  });

  it('from space: black beside the planet, a glow at its lit edge, nothing on its night side', () => {
    const sun: V3 = [1, 0, 0];
    const far: V3 = [0, 0, air.ground * 4];
    // well beside the planet
    expect(Math.max(...seen(far, [0, 1, -1], sun))).toBe(0);
    // through the air just above the ground at the edge, on the lit side
    const edge: V3 = [air.ground + air.height, 0, 0];
    const lit = seen(far, [edge[0] - far[0], edge[1] - far[1], edge[2] - far[2]], sun);
    expect(lit[2]).toBeGreaterThan(0.2);
    // from behind, straight onto the night side
    expect(Math.max(...seen([-air.ground * 4, 0, 0], [1, 0, 0], sun))).toBeLessThan(0.02);
  });

  it('the air dims what lies behind it, the more the longer the way through it', () => {
    const sun = sunAt(60);
    const zenith = scatter(air, ground, up, sun).through, horizon = scatter(air, ground, norm([1, 0.02, 0]), sun).through;
    for (let c = 0; c < 3; c++) {
      expect(zenith[c]).toBeGreaterThan(horizon[c]);
      expect(zenith[c]).toBeLessThan(1);
      expect(horizon[c]).toBeGreaterThan(0);
    }
    // blue is dimmed most: the sun at the horizon is red
    expect(horizon[0]).toBeGreaterThan(horizon[2]);
  });

  it('has no edges in the sky: from one degree to the next the light changes only a little', () => {
    const o: V3 = [0, air.ground + 58, 0];
    for (const el of [-3, 2, 30]) {
      const sun = sunAt(el);
      for (const az of [0, Math.PI / 2, Math.PI]) {
        let last: V3 | null = null;
        for (let a = 0; a <= 80; a++) {
          const r = (a * Math.PI) / 180;
          const l = scatter(air, o, [Math.cos(r) * Math.cos(az), Math.sin(r), Math.cos(r) * Math.sin(az)], sun).light;
          if (last) for (let c = 0; c < 3; c++) expect(Math.abs(l[c] - last[c])).toBeLessThan(0.12 * Math.max(last[c], 0.02));
          last = l;
        }
      }
    }
  });
});
