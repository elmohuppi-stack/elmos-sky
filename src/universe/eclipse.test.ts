import { describe, expect, it } from 'vitest';
import { eclipseShare, overlapShare } from './eclipse';

describe('the eclipse by Pip', () => {
  it('covers nothing away from the sun, and the small disc of Pip covers at most its own area', () => {
    const sun = { x: 0, y: 0, z: 1_200_000 };
    expect(eclipseShare({ x: 15000, y: 0, z: 0 }, sun, 300, 30000)).toBe(0);
    // dead in front of the sun: Pip is smaller (0.02 rad against 0.025), so it covers its own disc only
    const full = eclipseShare({ x: 0, y: 0, z: 15000 }, sun, 300, 30000);
    expect(full).toBeCloseTo((0.02 / 0.025) ** 2, 6);
    expect(full).toBeLessThan(1);
  });

  it('grows smoothly as Pip comes in front of the sun', () => {
    const ra = 0.02, rb = 0.025;
    const shares = [0.07, 0.05, 0.03, 0.01, 0].map((d) => overlapShare(d, ra, rb));
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeGreaterThanOrEqual(shares[i - 1]);
    expect(shares[0]).toBe(0);
    expect(shares[4]).toBeCloseTo((ra / rb) ** 2, 6);
  });
});
