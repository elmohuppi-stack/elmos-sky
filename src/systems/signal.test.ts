import { describe, expect, it } from 'vitest';
import { levelOf, loudness, Receiver, RECEIVER } from './signal';

const sure = { cosAim: 1, dist: 100 };

describe('the signal receiver', () => {
  it('is loudest when the dial is on the frequency and the nose is on the source', () => {
    expect(levelOf(37, 37, 100, 1)).toBeCloseTo(1, 6);
    expect(levelOf(40, 37, 100, 1)).toBeLessThan(levelOf(38, 37, 100, 1));
    expect(levelOf(37, 37, 100, 0.5)).toBeLessThan(levelOf(37, 37, 100, 0.9));
  });

  it('is silent off the frequency, behind the nose, or out of reach', () => {
    expect(levelOf(37 + RECEIVER.width, 37, 100, 1)).toBe(0);
    expect(levelOf(37, 37, 100, -1)).toBe(0);
    expect(levelOf(37, 37, RECEIVER.reach + 1, 1)).toBe(0);
  });

  it('is a little quieter far off, but still loud at the reach', () => {
    expect(loudness(1, 0)).toBe(1);
    expect(loudness(1, RECEIVER.reach)).toBeCloseTo(0.5, 6);
  });

  it('tunes with the dial and keeps it between its ends', () => {
    const r = new Receiver();
    r.tune(1, 1);
    expect(r.dial).toBeCloseTo(RECEIVER.start + RECEIVER.rate, 6);
    r.tune(100, 1);
    expect(r.dial).toBe(RECEIVER.max);
    r.tune(100, -1);
    expect(r.dial).toBe(RECEIVER.min);
  });

  it('locks a source once its level has held for the dwell time, and reports it once', () => {
    const r = new Receiver();
    r.dial = 37;
    const src = [{ id: 'fragment-1', freq: 37, ...sure }];
    expect(r.update(0.5, src).locked).toBeNull();
    expect(r.update(0.5, src).locked).toBeNull();
    expect(r.update(0.6, src).locked).toBe('fragment-1');
    // reported once; the next frames stay quiet while it holds
    expect(r.update(1, src).locked).toBeNull();
    expect(r.update(1, src).best?.id).toBe('fragment-1');
  });

  it('does not lock when the tuning is lost before the dwell time', () => {
    const r = new Receiver();
    r.dial = 37;
    const src = [{ id: 'fragment-1', freq: 37, ...sure }];
    r.update(1, src);
    r.dial = 60;
    expect(r.update(0.1, src).locked).toBeNull();
    r.dial = 37;
    expect(r.update(1, src).locked).toBeNull();
    expect(r.update(0.6, src).locked).toBe('fragment-1');
  });

  it('picks the strongest of several sources', () => {
    const r = new Receiver();
    r.dial = 40;
    const best = r.update(0, [
      { id: 'weit', freq: 40, cosAim: 0.5, dist: 100 },
      { id: 'nah', freq: 40, cosAim: 1, dist: 100 },
    ]).best;
    expect(best?.id).toBe('nah');
  });
});
