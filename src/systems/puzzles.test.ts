import { describe, expect, it } from 'vitest';
import { aimedAt, shadowed, signPlace } from './puzzles';
import type { Dir } from '../gen/vec';

const R = 300;
const up: Dir = { x: 0, y: 0, z: 1 };

describe('the observatory sight', () => {
  const eye = { x: 0, y: 0, z: R + 1.7 };
  it('solves when the view points at a target above the horizon', () => {
    const target = { x: 0, y: 0, z: R + 9000 };
    expect(aimedAt(eye, { x: 0, y: 0, z: 1 }, up, target, 0.9976)).toBe(true);
    expect(aimedAt(eye, { x: 1, y: 0, z: 0 }, up, target, 0.9976)).toBe(false);
  });
  it('does not count a target below the horizon', () => {
    const below = { x: 0, y: 0, z: -9000 };
    expect(aimedAt(eye, { x: 0, y: 0, z: -1 }, up, below, 0.9976)).toBe(false);
  });
});

describe('the shadow of the standing stone', () => {
  const base: Dir = { x: 0, y: 0, z: R };
  const h = 9, r = 1.2;
  it('a point in the stone’s shadow is shadowed, one beside it is not', () => {
    // the sun low in the east: the shadow falls to the west, 9 m long at 45°
    const sun = { x: 1, y: 0, z: 1 };
    const inShadow = { x: -6, y: 0, z: R };
    const beside = { x: -6, y: 5, z: R };
    expect(shadowed(inShadow, sun, base, up, h, r)).toBe(true);
    expect(shadowed(beside, sun, base, up, h, r)).toBe(false);
  });
  it('nothing is shadowed while the sun is below the ground there', () => {
    expect(shadowed({ x: -6, y: 0, z: R }, { x: -1, y: 0, z: -1 }, base, up, h, r)).toBe(false);
  });
  it('the sign lies the given metres from the foot', () => {
    const unitBase: Dir = { x: 0, y: 0, z: 1 };
    const p = signPlace(unitBase, 20, 0, R);
    const d = Math.hypot(p.x - unitBase.x, p.y - unitBase.y, p.z - unitBase.z) * R;
    expect(d).toBeGreaterThan(19.5);
    expect(d).toBeLessThan(20.5);
  });
});
