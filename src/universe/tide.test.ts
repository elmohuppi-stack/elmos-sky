import { describe, expect, it } from 'vitest';
import { MIRA_TIDE } from '../data/tide';
import { tideAt } from './tide';

describe('the tide on Mira', () => {
  it('rises and falls within its amplitude, once per period', () => {
    const { amplitude, period } = MIRA_TIDE;
    expect(tideAt(0, amplitude, period)).toBeCloseTo(0, 9);
    expect(tideAt(period / 4, amplitude, period)).toBeCloseTo(amplitude, 9);
    expect(tideAt(3 * period / 4, amplitude, period)).toBeCloseTo(-amplitude, 9);
    expect(tideAt(period, amplitude, period)).toBeCloseTo(0, 9);
  });
});
