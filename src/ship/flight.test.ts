import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { EXPEDITION } from '../data/ships/expedition';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import type { WalkWorld } from '../player/walker';
import { footing, gearClearance, landingCheck, newShip, noShipInput, stepShip, surfaceR, type Ship, type ShipInput } from './flight';

const ground = makeGround(MIRA, MIRA_SITES);
const world: WalkWorld = { radius: MIRA.radius, g: MIRA.g, seaLevel: MIRA.seaLevel, height: ground.height, colliders: [] };
const STEP = 1 / 120;
const start = new Vector3(MIRA_SITES[0].dir.x, MIRA_SITES[0].dir.y, MIRA_SITES[0].dir.z).normalize();
const north = new Vector3(0, 1, 0).addScaledVector(start, -start.y).normalize();

function run(s: Ship, seconds: number, inp: Partial<ShipInput> = {}, each?: () => void): string[] {
  const msgs: string[] = [];
  for (let t = 0; t < seconds; t += STEP) {
    msgs.push(...stepShip(s, { ...noShipInput(), ...inp }, world, EXPEDITION, STEP));
    each?.();
  }
  return msgs;
}
const press = (s: Ship, inp: Partial<ShipInput>) => stepShip(s, { ...noShipInput(), ...inp }, world, EXPEDITION, STEP);
const height = (s: Ship) => s.pos.length() - surfaceR(world, s.pos.clone().normalize());

describe('ship', () => {
  it('stands on its four feet at the crash site', () => {
    const s = newShip(world, start, north);
    expect(s.mode).toBe('landed');
    expect(Math.abs(gearClearance(s, world))).toBeLessThan(0.05);
    run(s, 2);
    expect(s.vel.length()).toBe(0);
  });

  it('takes off with G, holds its height while hovering and lands again on flat ground', () => {
    const s = newShip(world, start, north);
    expect(press(s, { land: true })).toContain('Abgehoben');
    run(s, 2, { lift: 1 });
    // after letting go of Space it rises on for a moment (inertia), then holds
    run(s, 2);
    const h0 = height(s);
    expect(h0).toBeGreaterThan(8);
    run(s, 5);
    expect(s.mode).toBe('hover');
    expect(Math.abs(height(s) - h0)).toBeLessThan(0.5);
    expect(s.vel.length()).toBeLessThan(0.2);
    expect(press(s, { land: true })).toContain('Landeanflug');
    const msgs = run(s, 15);
    expect(msgs).toContain('Gelandet');
    expect(s.mode).toBe('landed');
    expect(Math.abs(gearClearance(s, world))).toBeLessThan(0.05);
  });

  it('flies at full throttle, turns with the mouse and never goes through the ground', () => {
    const s = newShip(world, start, north);
    press(s, { land: true });
    run(s, 2, { lift: 1 });
    let lowest = Infinity;
    // full throttle, then a long right turn low over the hills
    run(s, 6, { throttle: 1 }, () => (lowest = Math.min(lowest, gearClearance(s, world))));
    expect(s.mode).toBe('flight');
    run(s, 20, { throttle: 1, yaw: 0.2 * STEP }, () => (lowest = Math.min(lowest, gearClearance(s, world))));
    expect(s.vel.length()).toBeGreaterThan(EXPEDITION.maxSpeed * 0.9);
    expect(s.vel.length()).toBeLessThan(EXPEDITION.maxSpeed * 1.01);
    expect(lowest).toBeGreaterThan(-0.05);
    expect(Math.abs(s.q.length() - 1)).toBeLessThan(1e-9);
    // banking right in a right turn: the ship's up leans to the right
    const right = s.aim.clone().cross(s.pos.clone().normalize());
    expect(new Vector3(0, 1, 0).applyQuaternion(s.q).dot(right)).toBeGreaterThan(0.1);
  });

  it('breaks up when it dives into the ground, and then stays put', () => {
    const s = newShip(world, start, north);
    press(s, { land: true });
    run(s, 4, { lift: 1 });
    run(s, 6, { throttle: 1 });
    const msgs = run(s, 20, { throttle: 1, pitch: -1.2 * STEP });
    expect(msgs).toContain('Absturz');
    expect(s.mode).toBe('wrecked');
    const at = s.pos.clone();
    run(s, 2, { throttle: 1, lift: 1, land: true });
    expect(s.pos.distanceTo(at)).toBe(0);
  });

  it('touching down slowly is no crash', () => {
    const s = newShip(world, start, north);
    press(s, { land: true });
    run(s, 3, { lift: 1 });
    // sinking with C at full lift speed onto flat ground
    const msgs = run(s, 8, { lift: -1 });
    expect(msgs).not.toContain('Absturz');
    expect(s.mode).toBe('hover');
  });

  it('lands by itself with L, from fast flight and from high up', () => {
    // eastwards over the hills (north lies the sea)
    const s = newShip(world, start, start.clone().cross(north));
    press(s, { land: true });
    run(s, 3, { lift: 1 });
    run(s, 10, { throttle: 1 });
    expect(press(s, { autoLand: true }).join()).toMatch(/Landeplatz in \d+ m/);
    let msgs = run(s, 120);
    expect(msgs).not.toContain('Absturz');
    expect(msgs).toContain('Gelandet');
    expect(s.mode).toBe('landed');
    expect(footing(s, world).slope).toBeLessThanOrEqual(EXPEDITION.landMaxSlope);

    // from 1500 m over the ground, hovering
    press(s, { land: true });
    s.pos.addScaledVector(s.pos.clone().normalize(), 1500);
    run(s, 1);
    expect(press(s, { autoLand: true }).join()).toMatch(/Landeplatz/);
    msgs = run(s, 150);
    expect(msgs).not.toContain('Absturz');
    expect(msgs).toContain('Gelandet');
  });

  it('gives the controls back when the pilot steers', () => {
    const s = newShip(world, start, north);
    press(s, { land: true });
    run(s, 3, { lift: 1 });
    press(s, { autoLand: true });
    expect(s.auto).not.toBeNull();
    expect(press(s, { throttle: 1 })).toContain('Landeautomatik aus');
    expect(s.auto).toBeNull();
  });

  it('brakes to a hover with X and refuses to land while too fast', () => {
    const s = newShip(world, start, north);
    press(s, { land: true });
    run(s, 2, { lift: 1 });
    run(s, 8, { throttle: 1 });
    expect(press(s, { land: true }).join()).toMatch(/Zum Landen/);
    run(s, 15, { brake: true });
    expect(s.mode).toBe('hover');
    expect(s.vel.length()).toBeLessThan(0.5);
  });

  it('over a steep slope, G finds a place nearby and lands there instead', () => {
    // look around the crash site for ground too steep for the gear
    let steep: Ship | null = null;
    for (let i = 0; i < 400 && !steep; i++) {
      const a = i * 2.4, r = 100 + i * 6;
      const east = north.clone().cross(start);
      const dir = start.clone().addScaledVector(north, (Math.cos(a) * r) / MIRA.radius).addScaledVector(east, (Math.sin(a) * r) / MIRA.radius).normalize();
      const s = newShip(world, dir, north);
      const f = footing(s, world);
      if (!f.wet && f.slope > EXPEDITION.landMaxSlope + 8) steep = s;
    }
    expect(steep).not.toBeNull();
    const s = steep!;
    press(s, { land: true });
    run(s, 2, { lift: 1 });
    run(s, 3);
    expect(landingCheck(s, world, EXPEDITION).why).toMatch(/zu steil \(\d+°\)/);
    expect(press(s, { land: true }).join()).toMatch(/Hier zu steil \(\d+°\) · Landeplatz in \d+ m/);
    const from = s.pos.clone();
    const msgs = run(s, 40);
    expect(msgs).toContain('Gelandet');
    expect(s.mode).toBe('landed');
    expect(footing(s, world).slope).toBeLessThanOrEqual(EXPEDITION.landMaxSlope);
    // a short hop, not a long flight
    expect(s.pos.distanceTo(from)).toBeLessThan(130);
  });
});
