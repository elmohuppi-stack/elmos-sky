import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { dirOf, edgeOf, planeOf, ringStep, zoomLimits, zoomView, type PlaneFrame } from './planetmap';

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

  it('zooms about a point: the point under the pointer stays under it', () => {
    // the view shows 700 m to each side around (300, -200); the pointer is at (0.5, -0.5) of it
    const lim = { min: 40, max: 5000 };
    const z = zoomView({ c: { x: 300, y: -200 }, half: 700 }, 0.5, { x: 0.5, y: -0.5 }, lim);
    expect(z.half).toBeCloseTo(350, 9);
    // the point before: 300 + 0.5 · 700, −200 − 0.5 · 700; after: the same point under the same place
    expect(z.c.x + 0.5 * z.half).toBeCloseTo(300 + 0.5 * 700, 9);
    expect(z.c.y - 0.5 * z.half).toBeCloseTo(-200 - 0.5 * 700, 9);
  });

  it('keeps the zoom between its limits, and the centre where it is with no pointer offset', () => {
    const lim = { min: 40, max: 5000 };
    expect(zoomView({ c: { x: 1, y: 2 }, half: 700 }, 0.001, { x: 0, y: 0 }, lim).half).toBe(40);
    expect(zoomView({ c: { x: 1, y: 2 }, half: 700 }, 100, { x: 0, y: 0 }, lim).half).toBe(5000);
    expect(zoomView({ c: { x: 1, y: 2 }, half: 700 }, 2, { x: 0, y: 0 }, lim).c).toEqual({ x: 1, y: 2 });
  });

  it('limits the zoom out on a small planet, before the map folds over the far side', () => {
    expect(zoomLimits(5000).max).toBe(5000);
    expect(zoomLimits(300).max).toBeCloseTo(0.9 * Math.PI * 300, 9);
  });

  it('puts a point out of view on the edge, and leaves one in view alone', () => {
    const v = { c: { x: 0, y: 0 }, half: 700 };
    expect(edgeOf(v, { x: 100, y: -600 }, 0)).toBeNull();
    const e = edgeOf(v, { x: 1000, y: 200 }, 0)!;
    expect(e.x).toBeCloseTo(700, 9);
    expect(e.y).toBeCloseTo(140, 9);
    // inset: the edge is pulled in by the inset on the edge's own side
    const f = edgeOf(v, { x: 1000, y: 200 }, 20)!;
    expect(f.x).toBeCloseTo(680, 9);
    expect(f.y).toBeCloseTo(136, 9);
  });

  it('draws the distance rings closer when zoomed in', () => {
    expect(ringStep(700)).toBe(200);
    expect(ringStep(350)).toBe(100);
    expect(ringStep(87.5)).toBe(25);
  });
});
