import { describe, expect, it } from 'vitest';
import { HintClock } from './hints';

describe('Brummel hints', () => {
  it('gives three steps, the first after four minutes, the others three minutes apart', () => {
    const c = new HintClock();
    c.reset(0);
    expect(c.tick(239_000, true)).toBe(0);
    expect(c.tick(240_000, true)).toBe(1);
    expect(c.tick(300_000, true)).toBe(0);
    expect(c.tick(420_000, true)).toBe(2);
    expect(c.tick(600_000, true)).toBe(3);
    expect(c.tick(900_000, true)).toBe(0);
  });

  it('gives nothing while no question is open, and starts again after progress', () => {
    const c = new HintClock();
    c.reset(0);
    expect(c.tick(500_000, false)).toBe(0);
    c.reset(500_000);
    expect(c.tick(600_000, true)).toBe(0);
    expect(c.tick(740_000, true)).toBe(1);
  });
});
