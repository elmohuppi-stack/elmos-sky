import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { dirOf, planeOf, type PlaneFrame } from './planetmap';

// the start site at the pole: up is +Y, east +X, north +Z (the frame of world/place.ts, here by hand)
const F: PlaneFrame = { up: new Vector3(0, 1, 0), east: new Vector3(1, 0, 0), north: new Vector3(0, 0, 1) };
const R = 5000;

describe('the planet map', () => {
  it('puts east to the right and north up, in metres', () => {
    const east = dirOf(F, { x: 100, y: 0 }, R);
    expect(east.x).toBeGreaterThan(0);
    expect(Math.abs(east.z)).toBeLessThan(1e-9);
    const north = dirOf(F, { x: 0, y: 200 }, R);
    expect(north.z).toBeGreaterThan(0);
    expect(Math.abs(north.x)).toBeLessThan(1e-9);
  });

  it('is the inverse of dirOf', () => {
    for (const p of [{ x: 0, y: 0 }, { x: 300, y: -450 }, { x: -700, y: 120 }]) {
      const back = planeOf(F, dirOf(F, p, R), R);
      expect(back.x).toBeCloseTo(p.x, 6);
      expect(back.y).toBeCloseTo(p.y, 6);
    }
  });

  it('keeps the distance from the start site along the sphere', () => {
    // 1000 m east of the start site is 1000 m along the surface: the angle is 1000 / R
    const d = dirOf(F, { x: 1000, y: 0 }, R);
    expect(Math.acos(d.dot(F.up))).toBeCloseTo(1000 / R, 9);
  });
});
