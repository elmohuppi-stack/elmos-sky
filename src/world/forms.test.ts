import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { PLANETS } from '../data/planets';
import { formsOf } from './forms';

/** every geometry the scatter draws needs positions, normals and colours, and some triangles */
function drawable(g: BufferGeometry) {
  expect(g.getAttribute('position').count).toBeGreaterThan(0);
  expect(g.getAttribute('normal').count).toBe(g.getAttribute('position').count);
  expect(g.getAttribute('color').count).toBe(g.getAttribute('position').count);
}

describe('the plants and stones of the planets of their own', () => {
  it('the desert has a cactus and rock, and no glowing plant', () => {
    const f = formsOf('wueste', 0xa8603f);
    drawable(f.rock);
    drawable(f.bush!);
    expect(f.glow).toBeUndefined();
  });

  it('the volcano and the ice have a glowing plant whose glowing part is drawable', () => {
    for (const s of ['vulkan', 'eis'] as const) {
      const f = formsOf(s, 0x2d2624);
      drawable(f.rock);
      drawable(f.glow!.body);
      drawable(f.glow!.glow);
      expect(f.bush).toBeUndefined();
    }
  });

  it('each planet with a scenery is one of the planets with ground', () => {
    expect(PLANETS.dorn.scenery).toBe('wueste');
    expect(PLANETS.esse.scenery).toBe('vulkan');
    expect(PLANETS.glas.scenery).toBe('eis');
    expect(PLANETS.mira.scenery).toBeUndefined();
  });
});
