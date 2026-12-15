import { describe, expect, it } from 'vitest';
import { Inventory } from './inventory';

describe('inventory: three counters (Plan 5.6)', () => {
  it('counts each resource and tells of changes', () => {
    const inv = new Inventory();
    let changes = 0;
    inv.onChange = () => changes++;
    expect(inv.add('mineral', 25)).toBe(0);
    expect(inv.count('mineral')).toBe(25);
    expect(inv.add('bio', 4)).toBe(0);
    expect(inv.add('kristall', 2)).toBe(0);
    expect(changes).toBe(3);
    expect(inv.count('kristall')).toBe(2);
  });

  it('has no limit: a lot of one resource still fits', () => {
    const inv = new Inventory();
    expect(inv.add('bio', 1000)).toBe(0);
    expect(inv.count('bio')).toBe(1000);
  });

  it('removes only when all of them are carried', () => {
    const inv = new Inventory();
    inv.add('mineral', 25);
    expect(inv.remove('mineral', 26)).toBe(false);
    expect(inv.count('mineral')).toBe(25);
    expect(inv.remove('mineral', 25)).toBe(true);
    expect(inv.count('mineral')).toBe(0);
  });

  it('lists every resource in data order, as copies', () => {
    const inv = new Inventory();
    inv.add('bio', 3);
    const list = inv.list();
    expect(list.map((x) => x.id)).toEqual(['mineral', 'bio', 'kristall']);
    expect(list[1]).toEqual({ id: 'bio', n: 3 });
    list[1]!.n = 99;
    expect(inv.count('bio')).toBe(3);
  });

  it('saves and restores its counters', () => {
    const inv = new Inventory();
    inv.add('bio', 4);
    inv.add('kristall', 2);
    const saved = JSON.parse(JSON.stringify(inv.snapshot()));
    expect(saved.saveVersion).toBe(3);
    const copy = new Inventory();
    copy.restore(saved);
    expect(copy.count('bio')).toBe(4);
    expect(copy.count('kristall')).toBe(2);
    expect(copy.count('mineral')).toBe(0);
  });

  it('reads a version 2 save with slots: the stacks are summed into the counters', () => {
    const inv = new Inventory();
    inv.restore({
      saveVersion: 2,
      slots: [{ id: 'mineral', n: 20 }, null, { id: 'mineral', n: 7 }, { id: 'kristall', n: 3 }],
      tool: true,
    });
    expect(inv.count('mineral')).toBe(27);
    expect(inv.count('kristall')).toBe(3);
    expect(inv.count('bio')).toBe(0);
  });

  it('drops what it does not know and keeps negative or broken counts out', () => {
    const inv = new Inventory();
    inv.restore({ saveVersion: 3, counts: { mineral: -4, bio: 2.7, gold: 9 } as never });
    expect(inv.count('mineral')).toBe(0);
    expect(inv.count('bio')).toBe(2);
    expect(inv.list().reduce((s, x) => s + x.n, 0)).toBe(2);
  });
});

describe('inventory: the tool (Phase 5)', () => {
  it('starts with the tool in hand, keeps it through a save, and reads a version 1 save as carrying it', () => {
    const inv = new Inventory();
    expect(inv.hasTool()).toBe(true);
    inv.tool = false;
    const saved = inv.snapshot();
    const back = new Inventory();
    back.restore(saved);
    expect(back.hasTool()).toBe(false);
    const old = new Inventory();
    old.tool = false;
    old.restore({ saveVersion: 1, slots: [] });
    expect(old.hasTool()).toBe(true);
  });
});
