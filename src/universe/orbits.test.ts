import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { HOME_SYSTEM } from '../data/system';
import { bodyPosition, orbitFrame } from './orbits';

const sunDir = new Vector3(0.3, 0.8, -0.2).normalize();
const f = orbitFrame(HOME_SYSTEM, sunDir, new Vector3(1, 0, 0));

describe('orbits', () => {
  it('puts the sun at its distance and builds a right-handed frame', () => {
    expect(f.sun.length()).toBeCloseTo(HOME_SYSTEM.sun.distance, 3);
    expect(f.a.dot(f.b)).toBeCloseTo(0, 12);
    expect(new Vector3().crossVectors(f.a, f.b).dot(f.n)).toBeCloseTo(1, 12);
  });

  it('keeps every body on its circle and brings it back after one period', () => {
    for (const b of HOME_SYSTEM.bodies) {
      const centre = b.parent === 'sun' ? f.sun : new Vector3();
      for (const t of [0, 123, b.period / 3]) {
        expect(bodyPosition(b, f, t, new Vector3()).distanceTo(centre)).toBeCloseTo(b.orbit, 3);
      }
      const p0 = bodyPosition(b, f, 0, new Vector3()), p1 = bodyPosition(b, f, b.period, new Vector3());
      expect(p0.distanceTo(p1)).toBeLessThan(1e-3 * b.orbit);
    }
  });

  it('keeps neighbouring planets 300 to 800 km apart in their circles and Pip 15 km from Mira (GDD)', () => {
    const radii = [...HOME_SYSTEM.bodies.filter((b) => b.parent === 'sun').map((b) => b.orbit), HOME_SYSTEM.sun.distance].sort((a, b) => a - b);
    for (let i = 1; i < radii.length; i++) {
      expect(radii[i] - radii[i - 1]).toBeGreaterThanOrEqual(300_000);
      expect(radii[i] - radii[i - 1]).toBeLessThanOrEqual(800_000);
    }
    expect(HOME_SYSTEM.bodies.find((b) => b.id === 'pip')!.orbit).toBe(15000);
  });
});
