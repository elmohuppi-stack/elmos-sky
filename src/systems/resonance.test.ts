import { describe, expect, it } from 'vitest';
import { Resonance } from './resonance';

describe('the resonance field on Glas', () => {
  it('rings in the right order and is solved once', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    expect(r.ring(2)).toBe('ok');
    expect(r.ring(0)).toBe('ok');
    expect(r.ring(3)).toBe('ok');
    expect(r.ring(1)).toBe('fertig');
    expect(r.isSolved).toBe(true);
    expect(r.ring(2)).toBe('ruhe');
  });

  it('a wrong crystal starts the order again', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    expect(r.ring(2)).toBe('ok');
    expect(r.ring(3)).toBe('falsch');
    expect(r.progress).toBe(0);
    // the crystal that was wrong is no start: the order starts from its first again
    expect(r.ring(0)).toBe('falsch');
    expect(r.progress).toBe(0);
  });

  it('a wrong first crystal is a wrong ring; the right first one is ok', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    expect(r.ring(1)).toBe('falsch');
    expect(r.ring(2)).toBe('ok');
  });

  it('the same crystal twice in a row is wrong, the order is not kept', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    expect(r.ring(2)).toBe('ok');
    expect(r.ring(2)).toBe('falsch');
  });

  it('a pause longer than the window starts the order again', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    r.ring(2);
    r.update(20);
    expect(r.progress).toBe(0.25);
    r.update(6);
    expect(r.progress).toBe(0);
    // so the next crystal of the old order is wrong now
    expect(r.ring(0)).toBe('falsch');
  });

  it('no pause runs while no order is under way', () => {
    const r = new Resonance([2, 0, 3, 1], 25);
    r.update(1000);
    expect(r.progress).toBe(0);
    expect(r.ring(2)).toBe('ok');
  });

  it('the nearest crystal in reach is the one that rings; none when all are too far', () => {
    expect(Resonance.near([3, 12, 8, 30], 9)).toBe(0);
    expect(Resonance.near([12, 14, 11, 30], 9)).toBeNull();
    expect(Resonance.near([9, 4], 9)).toBe(1);
  });
});
