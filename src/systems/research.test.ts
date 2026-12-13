import { describe, expect, it } from 'vitest';
import { Inventory } from './inventory';
import { Research } from './research';

describe('research station', () => {
  it('builds a blueprint only when its cost is carried, and pays it', () => {
    const inv = new Inventory();
    const r = new Research();
    inv.add('mineral', 5);
    inv.add('kristall', 2);
    expect(r.build('triebwerk', inv)).toBe(false);
    expect(inv.count('mineral')).toBe(5);
    inv.add('mineral', 1);
    expect(r.build('triebwerk', inv)).toBe(true);
    expect(r.has('triebwerk')).toBe(true);
    expect(inv.count('mineral')).toBe(0);
    expect(inv.count('kristall')).toBe(0);
  });

  it('does not pay twice, and unknown blueprints are refused', () => {
    const inv = new Inventory();
    const r = new Research();
    inv.add('mineral', 50);
    inv.add('kristall', 50);
    expect(r.build('triebwerk', inv)).toBe(true);
    expect(r.build('triebwerk', inv)).toBe(false);
    expect(r.build('gibt-es-nicht', inv)).toBe(false);
    expect(inv.count('mineral')).toBe(44);
  });

  it('saves and restores the built blueprints, dropping unknown ids', () => {
    const r = new Research();
    const inv = new Inventory();
    inv.add('mineral', 20);
    inv.add('kristall', 20);
    r.build('triebwerk', inv);
    const copy = new Research();
    copy.restore({ saveVersion: 1, done: ['triebwerk', 'triebwerk', 'alt'] });
    expect(copy.has('triebwerk')).toBe(true);
    expect(copy.snapshot().done).toEqual(['triebwerk']);
  });
});
