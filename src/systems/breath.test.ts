import { describe, expect, it } from 'vitest';
import { Breath, BREATH, breathCapacity } from './breath';

describe('breath under water', () => {
  it('the capacity grows with the diving gear', () => {
    expect(breathCapacity(() => false)).toBe(BREATH.base);
    expect(breathCapacity((id) => id === 'tauchgeraet-1')).toBe(BREATH.gear1);
    expect(breathCapacity((id) => id === 'tauchgeraet-2')).toBe(BREATH.gear2);
  });

  it('runs out under water, reports empty, and comes back above the surface', () => {
    const b = new Breath();
    b.max = BREATH.base;
    b.air = BREATH.base;
    expect(b.update(BREATH.base - 1, true).empty).toBe(false);
    expect(b.update(2, true)).toEqual({ empty: true });
    expect(b.air).toBe(0);
    b.update(1, false);
    expect(b.air).toBeCloseTo(BREATH.refill, 6);
    b.update(100, false);
    expect(b.air).toBe(BREATH.base);
  });
});
