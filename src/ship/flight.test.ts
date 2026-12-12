import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA } from '../data/planets/mira';
import { EXPEDITION } from '../data/ships/expedition';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import type { WalkWorld } from '../player/walker';
import { footing, gearClearance, landingCheck, newShip, noShipInput, type SpaceInfo, stepShip, surfaceR, type Ship, type ShipInput } from './flight';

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

describe('ship in space', () => {
  const air = MIRA.sky.top;
  const pip = start.clone().multiplyScalar(MIRA.radius + 15000);
  const info = (): SpaceInfo => ({
    ceiling: air,
    targets: [
      { id: 'mira', name: 'Mira', pos: new Vector3(), stop: MIRA.radius + air * 1.15 },
      { id: 'pip', name: 'Pip', pos: pip, stop: 300 + 500 },
    ],
  });
  const fly = (s: Ship, seconds: number, inp: Partial<ShipInput> = {}, each?: (msgs: string[]) => void) => {
    const msgs: string[] = [];
    for (let t = 0; t < seconds; t += STEP) {
      const m = stepShip(s, { ...noShipInput(), ...inp }, world, EXPEDITION, STEP, info());
      msgs.push(...m);
      each?.(m);
    }
    return msgs;
  };
  /** a ship high over the crash site, flying level towards north */
  const high = (alt: number) => {
    const s = newShip(world, start, north);
    s.pos.copy(start).multiplyScalar(MIRA.radius + alt);
    s.mode = 'flight';
    s.throttle = 0.5;
    return s;
  };

  it('above the air it flies without a horizon: up to 2 km/s, free roll, X to a stop', () => {
    const s = high(air + 3000);
    fly(s, 0.1);
    expect(s.mode).toBe('space');
    fly(s, 25, { throttle: 1 });
    expect(s.vel.length()).toBeGreaterThan(EXPEDITION.spaceMax * 0.95);
    // a roll stays where it was left: no levelling in space
    const upBefore = new Vector3(0, 1, 0).applyQuaternion(s.q);
    fly(s, 1, { roll: 1 });
    const rolled = new Vector3(0, 1, 0).applyQuaternion(s.q);
    fly(s, 2);
    expect(new Vector3(0, 1, 0).applyQuaternion(s.q).angleTo(rolled)).toBeLessThan(0.01);
    expect(rolled.angleTo(upBefore)).toBeGreaterThan(1);
    fly(s, 12, { brake: true });
    expect(s.vel.length()).toBeLessThan(1);
  });

  it('the pulse drive races to Pip and stops over it, without overshooting', () => {
    const s = high(air + 3000);
    fly(s, 0.1);
    // nose at Pip
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), pip.clone().sub(s.pos).normalize());
    let closest = Infinity, top = 0;
    const msgs = fly(s, 20, { boost: true }, () => {
      closest = Math.min(closest, s.pos.distanceTo(pip));
      top = Math.max(top, s.vel.length());
    });
    expect(msgs).toContain('Pulsantrieb: Kurs auf Pip');
    expect(msgs).toContain('Angekommen bei Pip');
    expect(top).toBeGreaterThan(3000);
    expect(closest).toBeGreaterThan(790);
    expect(s.pos.distanceTo(pip)).toBeLessThan(810);
    expect(s.vel.length()).toBe(0);
  });

  it('Shift without a target in front only says so', () => {
    const s = high(air + 3000);
    fly(s, 0.1);
    // nose along the ground: neither Mira below nor Pip above is in front
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), north.clone().cross(start).normalize());
    const msgs = fly(s, 1, { boost: true });
    expect(msgs.filter((m) => m.startsWith('Pulsantrieb')).length).toBe(1);
    expect(s.pulse).toBeNull();
  });

  it('diving at full speed from space, it slows down in time and does not crash', () => {
    const s = high(air + 15000);
    fly(s, 0.1);
    // nose straight down, full throttle
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), start.clone().negate());
    // down to 200 m over the ground (the dive itself, held on to the ground, would crash in any air): by then
    // it must have slowed down to what the air allows, and nothing may have gone wrong on the way
    let seconds = 0;
    while (height(s) > 200 && seconds < 90) {
      fly(s, 1, { throttle: 1 });
      seconds++;
    }
    expect(height(s)).toBeLessThanOrEqual(200);
    expect(s.mode).toBe('flight');
    expect(s.vel.length()).toBeLessThan(EXPEDITION.maxSpeed * EXPEDITION.boost);
  });

  it('back in the air it keeps its heading and rolls level again by itself', () => {
    const s = high(air + 500);
    fly(s, 0.1);
    expect(s.mode).toBe('space');
    // nose 30° down at low throttle, rolled over, sinking into the air
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), north.clone().multiplyScalar(Math.cos(0.52)).addScaledVector(start, -Math.sin(0.52)));
    s.throttle = 0.1;
    fly(s, 0.8, { roll: 1 });
    const before = s.q.clone();
    let jump = 0, last = s.q.clone();
    fly(s, 12, {}, () => {
      jump = Math.max(jump, last.angleTo(s.q));
      last.copy(s.q);
    });
    expect(s.mode).toBe('flight');
    // no snap from one step to the next
    expect(jump).toBeLessThan(0.05);
    expect(before.angleTo(s.q)).toBeGreaterThan(0.3);
    expect(Math.abs(s.bank)).toBeLessThan(0.3);
  });
});

describe('ship in space, targets', () => {
  const air = MIRA.sky.top;
  /** a ship standing still well above the air over the crash site, nose along the ground */
  const still = () => {
    const s = newShip(world, start, north);
    s.pos.copy(start).multiplyScalar(MIRA.radius + air + 3000);
    s.mode = 'flight';
    stepShip(s, noShipInput(), world, EXPEDITION, STEP, { ceiling: air, targets: [] });
    s.vel.set(0, 0, 0);
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), north.clone().cross(start).normalize());
    return s;
  };

  it('with a target picked the pulse goes there wherever the nose points', () => {
    const s = still();
    expect(s.mode).toBe('space');
    // the target behind the ship
    const goal = s.pos.clone().addScaledVector(north.clone().cross(start).normalize(), -60000);
    const info: SpaceInfo = { ceiling: air, targets: [{ id: 'x', name: 'X', pos: goal, stop: 1000 }], selected: 'x' };
    const msgs: string[] = [];
    for (let t = 0; t < 30 && !msgs.includes('Angekommen bei X'); t += STEP) msgs.push(...stepShip(s, { ...noShipInput(), boost: true }, world, EXPEDITION, STEP, info));
    expect(msgs).toContain('Pulsantrieb: Kurs auf X');
    expect(msgs).toContain('Angekommen bei X');
    expect(s.pos.distanceTo(goal)).toBeLessThan(1010);
  });

  it('a moving target: the pulse keeps up with it and leaves the ship moving along', () => {
    const s = still();
    const across = north.clone().cross(start).normalize();
    const goal = s.pos.clone().addScaledVector(across, 200_000), v = north.clone().multiplyScalar(1200);
    const info: SpaceInfo = { ceiling: air, targets: [{ id: 'd', name: 'Dorn', pos: goal, stop: 10000, vel: v }], selected: 'd' };
    const msgs: string[] = [];
    for (let t = 0; t < 60 && !msgs.includes('Angekommen bei Dorn'); t += STEP) {
      goal.addScaledVector(v, STEP);
      msgs.push(...stepShip(s, { ...noShipInput(), boost: true }, world, EXPEDITION, STEP, info));
    }
    expect(msgs).toContain('Angekommen bei Dorn');
    expect(s.pos.distanceTo(goal)).toBeLessThan(10050);
    expect(s.vel.distanceTo(v)).toBeLessThan(1);
    // afterwards, without Shift and with the drift there, it stays with the planet
    const gap = s.pos.distanceTo(goal);
    const near: SpaceInfo = { ceiling: air, targets: info.targets, drift: v };
    for (let t = 0; t < 5; t += STEP) {
      goal.addScaledVector(v, STEP);
      stepShip(s, noShipInput(), world, EXPEDITION, STEP, near);
    }
    expect(Math.abs(s.pos.distanceTo(goal) - gap)).toBeLessThan(5);
  });

  it('a target picked that the ship is already at: it says so and stays', () => {
    const s = still();
    const goal = s.pos.clone().addScaledVector(start, 500);
    const msgs = stepShip(s, { ...noShipInput(), boost: true }, world, EXPEDITION, STEP, { ceiling: air, targets: [{ id: 'x', name: 'X', pos: goal, stop: 600 }], selected: 'x' });
    expect(msgs).toContain('Schon bei X');
    expect(s.pulse).toBeNull();
  });
});

describe('ship in space, limits', () => {
  const air = MIRA.sky.top;
  it('the pulse drive keeps the ship in space even where its way dips into the upper air', () => {
    const s = newShip(world, start, north);
    s.pos.copy(start).multiplyScalar(MIRA.radius + air + 100);
    s.mode = 'flight';
    // a target low and far ahead: the straight way runs below where space begins
    const goal = start.clone().applyAxisAngle(north.clone().cross(start).normalize(), 0.6).multiplyScalar(MIRA.radius + air * 0.6);
    const info = (): SpaceInfo => ({ ceiling: air, targets: [{ id: 'x', name: 'X', pos: goal, stop: 400 }] });
    stepShip(s, noShipInput(), world, EXPEDITION, STEP, info());
    s.q.setFromUnitVectors(new Vector3(0, 0, 1), goal.clone().sub(s.pos).normalize());
    const modes = new Set<string>();
    const msgs: string[] = [];
    for (let t = 0; t < 20 && !msgs.includes('Angekommen bei X'); t += STEP) {
      msgs.push(...stepShip(s, { ...noShipInput(), boost: true }, world, EXPEDITION, STEP, info()));
      if (s.pulse) modes.add(s.mode);
    }
    expect(msgs).toContain('Angekommen bei X');
    expect([...modes]).toEqual(['space']);
  });

  it('the landing automatic refuses while the ship is faster than it flies in the air', () => {
    const s = newShip(world, start, north);
    s.pos.copy(start).multiplyScalar(MIRA.radius + 3000);
    s.mode = 'flight';
    s.vel.copy(north).multiplyScalar(1500);
    const msgs = stepShip(s, { ...noShipInput(), autoLand: true }, world, EXPEDITION, STEP);
    expect(msgs).toContain('Zu schnell für die Landeautomatik (X bremst)');
    expect(s.auto).toBeNull();
  });

  it('from high over the sea (after a pulse) the landing automatic looks far around and lands in time', () => {
    // north of the crash site lies the sea; the ship stands still just over the air, as the pulse drive leaves it
    const over = start.clone().applyAxisAngle(start.clone().cross(north).normalize(), 1500 / MIRA.radius);
    expect(world.height(over)).toBeLessThan(MIRA.seaLevel!);
    const s = newShip(world, start, north);
    s.pos.copy(over).multiplyScalar(MIRA.radius + air + 250);
    s.mode = 'flight';
    expect(press(s, { autoLand: true }).join()).toMatch(/Landeplatz in \d+ m/);
    const msgs = run(s, 90);
    expect(msgs).not.toContain('Absturz');
    expect(msgs).toContain('Gelandet');
  });
});
