import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HOME_SYSTEM } from '../data/system';
import { LEAVE, pickFrame, REACH, rebase } from './frames';
import { bodyPosition, bodyVelocity, orbitFrame } from './orbits';

const f = orbitFrame(HOME_SYSTEM, new Vector3(0.3, 0.8, 0.5), new Vector3(1, 0, 0));
const pip = HOME_SYSTEM.bodies.find((b) => b.id === 'pip')!;

describe('frames', () => {
  it('a body’s velocity is the change of its position', () => {
    for (const t of [0, 123.4, 1000]) {
      const h = 0.01, a = bodyPosition(pip, f, t - h, new Vector3()), b = bodyPosition(pip, f, t + h, new Vector3());
      const numeric = b.sub(a).divideScalar(2 * h);
      expect(bodyVelocity(pip, f, t, new Vector3()).distanceTo(numeric)).toBeLessThan(1e-3);
    }
    // 15 km in 1500 s: about 63 m/s
    expect(bodyVelocity(pip, f, 0, new Vector3()).length()).toBeCloseTo((2 * Math.PI * pip.orbit) / pip.period, 6);
  });

  it('changing frame keeps the ship where it is and as fast as it moves', () => {
    const t = 300;
    const home = { pos: new Vector3(), vel: new Vector3() };
    const moon = { pos: bodyPosition(pip, f, t, new Vector3()), vel: bodyVelocity(pip, f, t, new Vector3()) };
    const pos = moon.pos.clone().add(new Vector3(500, 2000, -100)), vel = new Vector3(120, -30, 10);
    const p = pos.clone(), v = vel.clone();
    rebase(p, v, home, moon);
    expect(p.distanceTo(new Vector3(500, 2000, -100))).toBeLessThan(1e-6);
    expect(v.distanceTo(vel.clone().sub(moon.vel))).toBeLessThan(1e-9);
    rebase(p, v, moon, home);
    expect(p.distanceTo(pos)).toBeLessThan(1e-6);
    expect(v.distanceTo(vel)).toBeLessThan(1e-9);
  });

  it('enters a moon’s frame within its reach and leaves it only a little farther out', () => {
    const moons = [{ id: 'pip', pos: new Vector3(15000, 0, 0), radius: 300 }];
    const at = (d: number) => new Vector3(15000 - d, 0, 0);
    expect(pickFrame('home', at(REACH * 300 + 50), moons)).toBe('home');
    expect(pickFrame('home', at(REACH * 300 - 50), moons)).toBe('pip');
    expect(pickFrame('pip', at(REACH * 300 + 50), moons)).toBe('pip');
    expect(pickFrame('pip', at(REACH * 300 * LEAVE + 50), moons)).toBe('home');
  });
});
