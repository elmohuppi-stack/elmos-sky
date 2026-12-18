import { describe, expect, it } from 'vitest';
import { Inventory } from './inventory';
import { Research } from './research';
import { shipGoal } from './goal';
import { goalHintText } from '../data/brummel';

describe('the ship goal (the engine)', () => {
  it('shows the engine with what is still missing, from the first minute on', () => {
    const r = new Research();
    const inv = new Inventory();
    const g = shipGoal(r, inv);
    expect(g?.title).toBe('Triebwerk reparieren');
    expect(g?.progress).toBe('Mineralien 0/6 · Energiekristalle 0/2');
    expect(g?.hint).toContain('Vorkommen');
  });

  it('counts what is carried, never more than the cost', () => {
    const r = new Research();
    const inv = new Inventory();
    inv.add('mineral', 4);
    inv.add('kristall', 9);
    expect(shipGoal(r, inv)?.progress).toBe('Mineralien 4/6 · Energiekristalle 2/2');
  });

  it('says to build once the cost is carried', () => {
    const r = new Research();
    const inv = new Inventory();
    inv.add('mineral', 6);
    inv.add('kristall', 2);
    expect(shipGoal(r, inv)?.hint).toContain('an der Forschungsstation (I) bauen');
  });

  it('names what is still short, singular and plural, and nothing once carried', () => {
    const r = new Research();
    const inv = new Inventory();
    inv.add('mineral', 5);
    inv.add('kristall', 1);
    expect(shipGoal(r, inv)?.short).toBe('1 Mineral und 1 Energiekristall');
    inv.add('mineral', 1);
    inv.add('kristall', 1);
    expect(shipGoal(r, inv)?.short).toBe('');
  });

  it('gives Brummel the three steps of the engine hint', () => {
    expect(goalHintText(1, '')).toContain('Absturzstelle');
    expect(goalHintText(2, '3 Mineralien')).toBe('Brummel: Es fehlen noch 3 Mineralien.');
    expect(goalHintText(2, '')).toContain('Forschungsstation (I)');
    expect(goalHintText(3, '3 Mineralien')).toContain('B halten');
    expect(goalHintText(3, '')).toContain('Ins Schiff gehen (E)');
  });

  it('is gone once the engine runs (also in Freiflug, where it is given)', () => {
    const r = new Research();
    r.given = ['triebwerk'];
    expect(shipGoal(r, new Inventory())).toBeNull();
  });
});
