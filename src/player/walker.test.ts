import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { newWalker, noWalkInput, stepWalker, type WalkWorld } from './walker';

const ground = makeGround(MIRA, MIRA_SITES);
const world: WalkWorld = { radius: MIRA.radius, g: MIRA.g, seaLevel: MIRA.seaLevel, height: ground.height, colliders: [] };
const start = MIRA_SITES.find((s) => s.kind === 'start')!;
const alt = (p: Vector3) => p.length() - MIRA.radius - ground.height(p.clone().normalize());

describe('walker', () => {
  it('stands still on the ground', () => {
    const w = newWalker(world, start.dir);
    for (let i = 0; i < 240; i++) stepWalker(w, noWalkInput(), world, 1 / 120);
    expect(w.onGround).toBe(true);
    expect(Math.abs(alt(w.pos))).toBeLessThan(1e-6);
    expect(w.vel.length()).toBeLessThan(1e-6);
  });

  it('jumps about a metre high and lands again', () => {
    const w = newWalker(world, start.dir);
    let top = 0;
    const input = noWalkInput();
    input.jump = true;
    stepWalker(w, input, world, 1 / 120);
    for (let i = 0; i < 240; i++) {
      stepWalker(w, noWalkInput(), world, 1 / 120);
      top = Math.max(top, alt(w.pos));
    }
    expect(top).toBeGreaterThan(0.8);
    expect(top).toBeLessThan(1.2);
    expect(w.onGround).toBe(true);
  });

  // the acceptance of phase 0: five minutes in one direction, without falling through or leaving the ground
  for (const heading of [0, 1.3, 2.6, 4.1]) {
    it(`runs five minutes on heading ${heading} without falling through`, () => {
      const w = newWalker(world, start.dir, new Vector3(1, 0, 0));
      const turn = noWalkInput();
      turn.yaw = heading;
      stepWalker(w, turn, world, 1 / 120);
      const input = noWalkInput();
      input.z = 1;
      input.run = true;
      let lowest = Infinity, airborne = 0;
      const from = w.pos.clone();
      for (let i = 0; i < 300 * 120; i++) {
        stepWalker(w, input, world, 1 / 120);
        const a = alt(w.pos);
        lowest = Math.min(lowest, a);
        if (!w.onGround) airborne++;
        expect(Number.isFinite(a)).toBe(true);
      }
      expect(lowest).toBeGreaterThan(-1e-6);
      expect(airborne / (300 * 120)).toBeLessThan(0.05);
      // it got somewhere (or was stopped by the sea or a steep slope, which is allowed)
      expect(w.pos.distanceTo(from)).toBeGreaterThan(5);
    });
  }

  it('does not walk into deep water', () => {
    // north-west of the crash site the sea starts after about 400 m
    const w = newWalker(world, start.dir);
    const sea = new Vector3(-0.8603098939614404, 0.19914762585025603, -0.46926230348309644).sub(w.pos.clone().normalize());
    const v = newWalker(world, start.dir, sea);
    const input = noWalkInput();
    input.z = 1;
    for (let i = 0; i < 120 * 120; i++) stepWalker(v, input, world, 1 / 120);
    expect(ground.height(v.pos.clone().normalize())).toBeGreaterThan((MIRA.seaLevel ?? 0) - 1.01);
  });

  it('is pushed out of an obstacle', () => {
    const w = newWalker(world, start.dir, new Vector3(0, 1, 0));
    const up = w.pos.clone().normalize();
    const rock = w.pos.clone().addScaledVector(w.fwd, 3).addScaledVector(up, 1);
    world.colliders = [{ center: rock, radius: 1.5 }];
    const input = noWalkInput();
    input.z = 1;
    for (let i = 0; i < 240; i++) stepWalker(w, input, world, 1 / 120);
    world.colliders = [];
    const flat = w.pos.clone().sub(rock);
    flat.addScaledVector(up, -flat.dot(up));
    expect(flat.length()).toBeGreaterThan(1.5 + 0.34);
  });
});
