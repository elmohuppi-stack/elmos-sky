import { describe, expect, it } from 'vitest';
import { Shield, heatExposed } from './hazard';

describe('hazard shield', () => {
  it('runs down while exposed and reports empty', () => {
    const s = new Shield(60, 10);
    expect(s.update(59, true).empty).toBe(false);
    expect(s.update(2, true)).toEqual({ empty: true });
    expect(s.left).toBe(0);
  });

  it('refills outside the zone and is full again after a reset', () => {
    const s = new Shield(60, 10);
    s.update(60, true);
    s.update(1, false);
    expect(s.left).toBeCloseTo(10, 6);
    s.update(100, false);
    expect(s.left).toBe(60);
    s.update(30, true);
    s.reset();
    expect(s.left).toBe(60);
  });
});

describe('heat on Dorn', () => {
  it('counts only in daylight, and not with protection', () => {
    expect(heatExposed(0.5, 0.1, false)).toBe(true);
    expect(heatExposed(0.05, 0.1, false)).toBe(false);
    expect(heatExposed(0.5, 0.1, true)).toBe(false);
  });
});
