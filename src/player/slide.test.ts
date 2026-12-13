import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { groundNormal, newWalker, noWalkInput, stepWalker, WALK, type WalkWorld } from './walker';

const ground = makeGround(MIRA, MIRA_SITES);
const world: WalkWorld = { radius: MIRA.radius, g: MIRA.g, seaLevel: MIRA.seaLevel, height: ground.height, colliders: [] };
const alt = (p: Vector3) => p.length() - MIRA.radius - ground.height(p.clone().normalize());

describe('slide', () => {
  it('a walker on a steep slope slides downhill without input', () => {
    const start = MIRA_SITES.find((s) => s.kind === 'start')!;
    const n = new Vector3();
    let found: Vector3 | null = null;
    // search a few kilometres around the start for ground steeper than the walk limit
    for (let a = 0; a < 60 && !found; a++) {
      for (let b = 0; b < 60 && !found; b++) {
        const d = new Vector3(start.dir.x, start.dir.y, start.dir.z).normalize();
        const u = d.clone().add(new Vector3(a * 0.0005, b * 0.0005, 0)).normalize();
        groundNormal(world, u, n);
        if (Math.acos(Math.min(1, n.dot(u))) > WALK.maxSlope + 0.05) found = u.clone();
      }
    }
    expect(found).not.toBeNull();
    const w = newWalker(world, { x: found!.x, y: found!.y, z: found!.z });
    let fastest = 0;
    for (let i = 0; i < 60; i++) {
      stepWalker(w, noWalkInput(), world, 1 / 120);
      fastest = Math.max(fastest, w.vel.length());
    }
    // gravity along the slope (about 8 m/s² here): half a second brings it past 2 m/s, it does not stand still
    expect(fastest).toBeGreaterThan(2);
    expect(Number.isFinite(alt(w.pos))).toBe(true);
  });
});
