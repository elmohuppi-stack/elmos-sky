import { MeshBasicMaterial, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { Terrain } from './terrain';

describe('terrain', () => {
  it('splits down to the finest level at the crash site and builds sane meshes', () => {
    const g = makeGround(MIRA, MIRA_SITES);
    const t = new Terrain({ radius: MIRA.radius, height: g.height, color: () => [0.5, 0.5, 0.5] }, new MeshBasicMaterial());
    const s = MIRA_SITES[0].dir;
    const eye = new Vector3(s.x, s.y, s.z).normalize();
    eye.multiplyScalar(MIRA.radius + g.height(eye) + 1.65);
    t.prebuild(eye);
    const st = t.stats();
    expect(t.maxLevel).toBe(8);
    expect(st.finest).toBe(t.maxLevel);
    expect(st.queued).toBe(0);
    expect(st.visible).toBeLessThan(400);
    for (const m of t.group.children as Mesh[]) {
      const pos = m.geometry.getAttribute('position').array as Float32Array;
      for (const v of pos) expect(Number.isFinite(v)).toBe(true);
      // geometry relative to the chunk centre: small numbers, good for float32
      expect(m.geometry.boundingSphere!.center.length()).toBeLessThan(MIRA.radius);
    }
  });
});
