import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { aimedTarget, closingSpeed, driftAt, eta, fmtDistance, fmtDuration, type NavTarget, nextTarget, surfaceDistance } from './nav';

const body = (id: string, pos: [number, number, number], radius: number, landable = true, vel: [number, number, number] = [0, 0, 0]): NavTarget => ({
  id, name: id, kind: 'planet', radius, pos: new Vector3(...pos), vel: new Vector3(...vel), stop: radius * 2, landable,
});

describe('navigation', () => {
  const mira = body('mira', [0, 0, 0], 5000);
  const pip = body('pip', [15000, 0, 0], 300);
  const dorn = body('dorn', [0, 500_000, 0], 4000, false, [1000, 0, 0]);
  const all = [mira, pip, dorn];

  it('measures to the surface and the closing speed against the target', () => {
    const at = new Vector3(0, 6000, 0);
    expect(surfaceDistance(mira, at)).toBeCloseTo(1000);
    // moving straight away from Mira
    expect(closingSpeed(mira, at, new Vector3(0, 50, 0))).toBeCloseTo(-50);
    // towards Dorn at 2 km/s while Dorn moves across: only the part along the line counts
    expect(closingSpeed(dorn, at, new Vector3(0, 2000, 0))).toBeCloseTo(2000);
    expect(eta(dorn, at, new Vector3(0, 2000, 0))).toBeCloseTo((500_000 - 6000 - 4000) / 2000);
    expect(eta(dorn, at, new Vector3(0, -10, 0))).toBeNull();
  });

  it('aims at what is in front, counting a near body from its rim', () => {
    const at = new Vector3(14000, 0, 0);
    // looking a little beside Pip, 1 km away: within its disc plus a few degrees
    const view = new Vector3(1, 0.35, 0).normalize();
    expect(aimedTarget(all, at, view, 0.1)?.id).toBe('pip');
    expect(aimedTarget(all, at, new Vector3(0, 0, 1), 0.1)).toBeNull();
    expect(aimedTarget(all, at, view, 0.1, (t) => t.id === 'pip')).toBeNull();
  });

  it('steps through the targets nearest first and then to none', () => {
    const at = new Vector3(14000, 0, 0);
    expect(nextTarget(all, at, null)?.id).toBe('pip');
    expect(nextTarget(all, at, 'pip')?.id).toBe('mira');
    expect(nextTarget(all, at, 'mira')?.id).toBe('dorn');
    expect(nextTarget(all, at, 'dorn')).toBeNull();
    // standing on Mira, Mira is left out
    expect(nextTarget(all, new Vector3(5001, 0, 0), null, (t) => t.id === 'mira')?.id).toBe('pip');
  });

  it('carries the ship near a far planet and lets go further out', () => {
    const out = new Vector3();
    expect(driftAt(all, new Vector3(0, 500_000 + 20000, 0), out)?.x).toBeCloseTo(1000);
    expect(driftAt(all, new Vector3(0, 500_000 + 48000, 0), out)?.x).toBeCloseTo(500);
    expect(driftAt(all, new Vector3(0, 500_000 + 80000, 0), out)).toBeNull();
    // Mira and Pip have their own frames: no drift there
    expect(driftAt(all, new Vector3(0, 6000, 0), out)).toBeNull();
  });

  it('writes distances and times readably', () => {
    expect(fmtDistance(850)).toBe('850 m');
    expect(fmtDistance(2345)).toBe('2,35 km');
    expect(fmtDistance(512_300)).toBe('512 km');
    expect(fmtDuration(9.2)).toBe('10 s');
    expect(fmtDuration(200)).toBe('3 min 20 s');
  });
});
