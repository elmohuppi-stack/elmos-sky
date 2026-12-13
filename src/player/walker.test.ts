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

  it('a jetpack burst lifts a few metres while jump is held, then the tank is empty until landing', () => {
    const w = newWalker(world, start.dir);
    const input = noWalkInput();
    input.jump = true;
    let top = 0;
    for (let i = 0; i < 120; i++) {
      stepWalker(w, input, world, 1 / 120);
      top = Math.max(top, alt(w.pos));
    }
    // held for a second: the burst starts after 0.25 s and runs for 0.75 s of the 1.2 s tank, so it climbs well above a jump
    expect(top).toBeGreaterThan(3);
    expect(w.fuel).toBeLessThan(0.6);
    for (let i = 0; i < 600 && !w.onGround; i++) stepWalker(w, input, world, 1 / 120);
    expect(w.onGround).toBe(true);
    for (let i = 0; i < 120; i++) stepWalker(w, noWalkInput(), world, 1 / 120);
    expect(w.fuel).toBeGreaterThan(1.1);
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
        // swimming is not falling: in the water the walker floats
        if (!w.onGround && !w.wet) airborne++;
        expect(Number.isFinite(a)).toBe(true);
      }
      expect(lowest).toBeGreaterThan(-1e-6);
      expect(airborne / (300 * 120)).toBeLessThan(0.05);
      // it got somewhere (or was stopped by a steep slope, which is allowed)
      expect(w.pos.distanceTo(from)).toBeGreaterThan(5);
    });
  }

  // the sea (Phase 5b): deep water is no wall, the walker swims. A point 500 m from the crash site over the sea
  // floor, about 16 m down (probed with the height function)
  const up0 = new Vector3(start.dir.x, start.dir.y, start.dir.z).normalize();
  const e1 = new Vector3(0, 1, 0).cross(up0).normalize(), e2 = new Vector3().crossVectors(up0, e1);
  const at = (r: number, a: number) =>
    up0.clone().addScaledVector(e1, (Math.cos(a) * r) / MIRA.radius).addScaledVector(e2, (Math.sin(a) * r) / MIRA.radius).normalize();
  const deep = at(500, Math.PI / 4);
  const depth = (w: { pos: Vector3 }) => (MIRA.seaLevel ?? 0) + MIRA.radius - w.pos.length();
  /** a swimmer 'metres' under the surface at the deep point, not touching the bottom */
  const swimmer = (metres: number) => {
    const w = newWalker(world, { x: deep.x, y: deep.y, z: deep.z });
    w.pos.copy(deep).multiplyScalar(MIRA.radius - metres);
    w.onGround = false;
    w.vel.set(0, 0, 0);
    return w;
  };

  it('the sea floor is deep there', () => {
    expect(ground.height(deep)).toBeLessThan(-10);
  });

  it('keeps its depth without keys: it neither sinks nor rises', () => {
    const w = swimmer(4);
    for (let i = 0; i < 20 * 120; i++) stepWalker(w, noWalkInput(), world, 1 / 120);
    expect(w.wet).toBe(true);
    expect(w.onGround).toBe(false);
    expect(depth(w)).toBeGreaterThan(3.99);
    expect(depth(w)).toBeLessThan(4.01);
  });

  it('dives with the dive key, rises with jump, and holds the depth when let go', () => {
    const w = swimmer(2);
    const down = noWalkInput();
    down.dive = true;
    for (let i = 0; i < 2 * 120; i++) stepWalker(w, down, world, 1 / 120);
    expect(depth(w)).toBeGreaterThan(4);
    // the momentum of the dive runs out in about a second, then the depth stays
    for (let i = 0; i < 120; i++) stepWalker(w, noWalkInput(), world, 1 / 120);
    const hold = depth(w);
    for (let i = 0; i < 5 * 120; i++) stepWalker(w, noWalkInput(), world, 1 / 120);
    expect(depth(w)).toBeCloseTo(hold, 1);
    const up = noWalkInput();
    up.jump = true;
    for (let i = 0; i < 2 * 120; i++) stepWalker(w, up, world, 1 / 120);
    expect(depth(w)).toBeLessThan(hold - 3);
  });

  it('swims where the look points: forward on the level, down when looking down', () => {
    const w = swimmer(2);
    const from = w.pos.clone();
    const input = noWalkInput();
    input.z = 1;
    for (let i = 0; i < 5 * 120; i++) stepWalker(w, input, world, 1 / 120);
    expect(w.pos.distanceTo(from)).toBeGreaterThan(8);
    expect(depth(w)).toBeCloseTo(2, 1);
    // looking down (pitch below zero), forward sinks
    w.pitch = -1;
    const before = depth(w);
    for (let i = 0; i < 2 * 120; i++) stepWalker(w, input, world, 1 / 120);
    expect(depth(w)).toBeGreaterThan(before + 1);
  });

  it('walks from the shore into the sea and swims on instead of stopping at a wall', () => {
    const shore = newWalker(world, start.dir);
    const toDeep = deep.clone().sub(shore.pos.clone().normalize());
    const w = newWalker(world, start.dir, toDeep);
    const input = noWalkInput();
    input.z = 1;
    // the sea floor under the walker (the walker itself floats at the surface)
    let wet = false, deepestFloor = 0;
    for (let i = 0; i < 150 * 120; i++) {
      stepWalker(w, input, world, 1 / 120);
      wet ||= w.wet;
      deepestFloor = Math.max(deepestFloor, -ground.height(w.pos.clone().normalize()));
      expect(Number.isFinite(w.pos.length())).toBe(true);
    }
    expect(wet).toBe(true);
    expect(deepestFloor).toBeGreaterThan(8);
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
