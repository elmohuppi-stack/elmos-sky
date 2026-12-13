import { describe, expect, it } from 'vitest';
import { Inventory, INVENTORY } from './inventory';

describe('inventory', () => {
  it('stacks one kind up to the stack size, then opens a new slot', () => {
    const inv = new Inventory();
    expect(inv.add('mineral', INVENTORY.stack)).toBe(0);
    expect(inv.count('mineral')).toBe(INVENTORY.stack);
    expect(inv.free).toBe(INVENTORY.slots - 1);
    expect(inv.add('mineral', 1)).toBe(0);
    expect(inv.count('mineral')).toBe(INVENTORY.stack + 1);
    expect(inv.free).toBe(INVENTORY.slots - 2);
  });

  it('gives back what does not fit, when all slots are full', () => {
    const inv = new Inventory();
    const all = INVENTORY.slots * INVENTORY.stack;
    expect(inv.add('bio', all + 5)).toBe(5);
    expect(inv.count('bio')).toBe(all);
    expect(inv.room('bio')).toBe(0);
    expect(inv.room('kristall')).toBe(0);
  });

  it('room counts the rest of a stack and the empty slots', () => {
    const inv = new Inventory();
    inv.add('kristall', 3);
    expect(inv.room('kristall')).toBe((INVENTORY.slots - 1) * INVENTORY.stack + INVENTORY.stack - 3);
    expect(inv.room('mineral')).toBe((INVENTORY.slots - 1) * INVENTORY.stack);
  });

  it('removes only when all of them are carried', () => {
    const inv = new Inventory();
    inv.add('mineral', 25);
    expect(inv.remove('mineral', 26)).toBe(false);
    expect(inv.count('mineral')).toBe(25);
    expect(inv.remove('mineral', 25)).toBe(true);
    expect(inv.count('mineral')).toBe(0);
    expect(inv.free).toBe(INVENTORY.slots);
  });

  it('tells of changes and saves and restores its slots', () => {
    const inv = new Inventory();
    let changes = 0;
    inv.onChange = () => changes++;
    inv.add('bio', 4);
    inv.add('kristall', 2);
    expect(changes).toBe(2);
    const copy = new Inventory();
    copy.restore(JSON.parse(JSON.stringify(inv.snapshot())));
    expect(copy.count('bio')).toBe(4);
    expect(copy.count('kristall')).toBe(2);
  });

  it('a restored stack that is too big is cut to the stack size', () => {
    const inv = new Inventory();
    inv.restore({ saveVersion: 1, slots: [{ id: 'mineral', n: 999 }] });
    expect(inv.count('mineral')).toBe(INVENTORY.stack);
  });
});

describe('inventory: the tool (Phase 5)', () => {
  it('starts with the tool in hand, keeps it through a save, and reads a version 1 save as carrying it', () => {
    const inv = new Inventory();
    expect(inv.hasTool()).toBe(true);
    inv.tool = false;
    const saved = inv.snapshot();
    expect(saved.saveVersion).toBe(2);
    const back = new Inventory();
    back.restore(saved);
    expect(back.hasTool()).toBe(false);
    const old = new Inventory();
    old.tool = false;
    old.restore({ saveVersion: 1, slots: [] });
    expect(old.hasTool()).toBe(true);
  });

  it('gives the slots in order for the view, as copies', () => {
    const inv = new Inventory();
    inv.add('bio', 3);
    const view = inv.stacks();
    expect(view).toHaveLength(INVENTORY.slots);
    expect(view[0]).toEqual({ id: 'bio', n: 3 });
    view[0]!.n = 99;
    expect(inv.count('bio')).toBe(3);
  });
});
