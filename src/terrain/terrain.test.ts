import { MeshBasicMaterial, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { groundColor } from '../render/palette';
import { chunkData, dirAt, N, type ChunkSpec, type TerrainSource } from './chunkData';
import type { ChunkSource } from './pool';
import { Terrain } from './terrain';

const ground = makeGround(MIRA, MIRA_SITES);
const src: TerrainSource = { radius: MIRA.radius, height: ground.height, color: () => [0.5, 0.5, 0.5] };

function eyeAtStart(): Vector3 {
  const s = MIRA_SITES[0].dir;
  const eye = new Vector3(s.x, s.y, s.z).normalize();
  return eye.multiplyScalar(MIRA.radius + ground.height(eye) + 1.65);
}

/** stands in for the worker pool: answers later, in order of priority, and drops what is no longer wanted */
function fakeWorkers(s: TerrainSource) {
  const asked: { spec: ChunkSpec; prio: () => number; alive: () => boolean; done: (a: ReturnType<typeof chunkData> | null) => void }[] = [];
  let built = 0, dropped = 0, disposed = false;
  const tick = () => setTimeout(() => {
    if (!asked.length) return;
    asked.sort((a, b) => a.prio() - b.prio());
    const j = asked.shift()!;
    if (j.alive()) {
      built++;
      j.done(chunkData(s, j.spec));
    } else {
      dropped++;
      j.done(null);
    }
    tick();
  }, 0);
  const source: ChunkSource = {
    request: (spec, prio, alive) => new Promise((done) => {
      asked.push({ spec, prio, alive, done });
      if (asked.length === 1) tick();
    }),
    dispose: () => (disposed = true),
  };
  return { source, stats: () => ({ built, dropped, disposed }) };
}

describe('terrain', () => {
  it('splits down to the finest level at the crash site and builds sane meshes', async () => {
    const t = new Terrain(src, new MeshBasicMaterial());
    await t.prebuild(eyeAtStart());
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
  }, 120_000); // a slow laptop needs more than the default 30 s (the roadmap's 0.1.22 note)

  it('builds the same ground from workers as on the main thread', async () => {
    const eye = eyeAtStart();
    const main = new Terrain(src, new MeshBasicMaterial());
    await main.prebuild(eye);
    const w = fakeWorkers(src);
    const viaWorkers = new Terrain(src, new MeshBasicMaterial(), w.source);
    expect(viaWorkers.inWorkers).toBe(true);
    await viaWorkers.prebuild(eye);
    expect(viaWorkers.stats()).toEqual(main.stats());
    // the same chunks at the same places with the same vertices
    const key = (m: Mesh) => `${m.position.x.toFixed(3)},${m.position.y.toFixed(3)},${m.position.z.toFixed(3)}`;
    const byPlace = new Map((main.group.children as Mesh[]).map((m) => [key(m), m]));
    for (const m of viaWorkers.group.children as Mesh[]) {
      const twin = byPlace.get(key(m));
      expect(twin).toBeDefined();
      expect(m.geometry.getAttribute('position').array).toEqual(twin!.geometry.getAttribute('position').array);
      // the bounding sphere worked out in the worker holds every vertex
      const pos = m.geometry.getAttribute('position').array as Float32Array, r = m.geometry.boundingSphere!.radius;
      for (let o = 0; o < pos.length; o += 3) expect(Math.hypot(pos[o], pos[o + 1], pos[o + 2])).toBeLessThanOrEqual(r + 1e-3);
    }
  });

  it('drops chunks nobody wants any more and frees the source on dispose', async () => {
    const w = fakeWorkers(src);
    const t = new Terrain(src, new MeshBasicMaterial(), w.source);
    const eye = eyeAtStart();
    await t.prebuild(eye);
    // look 1.5 km away for one frame, then come back before the new chunks there arrive: their parents
    // have meshes, so they merge and the chunks still waiting are skipped
    const away = eye.clone().normalize().add(new Vector3(0, 1500 / MIRA.radius, 0)).normalize().multiplyScalar(eye.length());
    t.update(away, 2);
    const asked = t.stats().queued;
    expect(asked).toBeGreaterThan(0);
    t.update(eye, 2);
    await t.prebuild(eye);
    expect(w.stats().dropped).toBeGreaterThan(0);
    expect(t.stats().queued).toBe(0);
    t.dispose();
    expect(w.stats().disposed).toBe(true);
    expect(t.group.children.length).toBe(0);
  });

  it('geomorphing: a new chunk slid all the way lies on its parent, its own shape near the player', async () => {
    // a parent at level 6 somewhere on a face, and its first child
    const level = 6, size = 2 / 2 ** level;
    const face = 4, u = -1 + size * 20, v = -1 + size * 20;
    const spec = (lv: number, cu: number, cv: number, sz: number, parent: ChunkSpec | null): ChunkSpec => {
      const d = dirAt(face, cu + sz / 2, cv + sz / 2, new Vector3());
      const c = d.multiplyScalar(MIRA.radius + ground.height(d));
      const edge = (MIRA.radius * Math.PI) / 2 / 2 ** lv;
      return { face, u: cu, v: cv, size: sz, center: [c.x, c.y, c.z], edge, parentCenter: parent ? parent.center : null, morphAt: parent ? parent.edge * 2 : 0 };
    };
    const ps = spec(level, u, v, size, null), cs = spec(level + 1, u, v, size / 2, ps);
    const parent = chunkData(src, ps), child = chunkData(src, cs);
    // a root does not slide
    expect(parent.err).toBe(0);
    expect(child.err).toBeGreaterThan(0);
    const G = N + 1;
    const world = (a: { pos: Float32Array }, c: number[], i: number, j: number, morph?: Float32Array) => {
      const o = (j * G + i) * 3;
      return new Vector3(a.pos[o] + c[0] + (morph?.[o] ?? 0), a.pos[o + 1] + c[1] + (morph?.[o + 1] ?? 0), a.pos[o + 2] + c[2] + (morph?.[o + 2] ?? 0));
    };
    // the child covers the parent's cells 0..N/2: its vertex (i, j) slid all the way is the parent's vertex
    // (i/2, j/2), or halfway along the parent's edge or cell diagonal (the one the triangles use)
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const got = world(child, cs.center, i, j, child.morph);
        const P = (a: number, b: number) => world(parent, ps.center, a, b);
        const want = i % 2 && j % 2 ? P((i + 1) / 2, (j - 1) / 2).add(P((i - 1) / 2, (j + 1) / 2)).multiplyScalar(0.5)
          : i % 2 ? P((i - 1) / 2, j / 2).add(P((i + 1) / 2, j / 2)).multiplyScalar(0.5)
          : j % 2 ? P(i / 2, (j - 1) / 2).add(P(i / 2, (j + 1) / 2)).multiplyScalar(0.5)
          : P(i / 2, j / 2);
        expect(got.distanceTo(want)).toBeLessThan(0.01);
      }
    }
    // every vertex knows the morph range
    expect(child.mpar[3]).toBeCloseTo(cs.morphAt, 3);
    // around the player the finest chunks are within 0.6 × their morph range: they show their own shape
    const t = new Terrain(src, new MeshBasicMaterial());
    const eye = eyeAtStart();
    await t.prebuild(eye);
    for (const m of t.group.children as Mesh[]) {
      if (!m.visible || m.position.distanceTo(eye) > 20) continue;
      const mp = m.geometry.getAttribute('mpar').array as Float32Array;
      const pc = new Vector3(mp[0], mp[1], mp[2]).add(m.position);
      expect(pc.distanceTo(eye)).toBeLessThan(0.6 * mp[3]);
    }
  });

  it('hands the worker plain data that survives postMessage and gives the same ground', () => {
    // functions cannot go to a worker: it gets the planet as data and builds ground and colours itself
    const planet = structuredClone(MIRA), sites = structuredClone(MIRA_SITES);
    const g = makeGround(planet, sites), col = groundColor(planet), col0 = groundColor(MIRA);
    for (const s of MIRA_SITES) {
      expect(g.height(s.dir)).toBe(ground.height(s.dir));
      expect(col(s.dir, 5, 0.1)).toEqual(col0(s.dir, 5, 0.1));
    }
  });
});
