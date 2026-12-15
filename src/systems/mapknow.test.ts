import { describe, expect, it } from 'vitest';
import { cellOf, MapKnowledge, MAPKNOW } from './mapknow';

describe('what the map may show', () => {
  it('starts with nothing seen and nothing found', () => {
    const k = new MapKnowledge();
    expect(k.hasSeen('mira', 0, 0)).toBe(false);
    expect(k.knows('mineral-1')).toBe(false);
  });

  it('sees the cells round a point, not those far away', () => {
    const k = new MapKnowledge();
    expect(k.see('mira', 0, 0, 50)).toBe(true);
    expect(k.hasSeen('mira', 0, 0)).toBe(true);
    expect(k.hasSeen('mira', 30, -30)).toBe(true);
    expect(k.hasSeen('mira', 200, 0)).toBe(false);
    // the same spot again adds nothing
    expect(k.see('mira', 0, 0, 50)).toBe(false);
    // each body has its own map
    expect(k.hasSeen('dorn', 0, 0)).toBe(false);
  });

  it('ignores what lies outside the map', () => {
    const k = new MapKnowledge();
    expect(cellOf(MAPKNOW.half + 1, 0)).toBe(-1);
    expect(k.see('mira', 5000, 5000, 50)).toBe(false);
  });

  it('finds a deposit once and tells of the change', () => {
    const k = new MapKnowledge();
    let changes = 0;
    k.onChange = () => changes++;
    expect(k.find('kristall-1')).toBe(true);
    expect(k.find('kristall-1')).toBe(false);
    expect(k.knows('kristall-1')).toBe(true);
    expect(changes).toBe(1);
  });

  it('comes back from its snapshot', () => {
    const k = new MapKnowledge();
    k.see('mira', -100, 40, 30);
    k.find('bio-1');
    const back = new MapKnowledge();
    back.restore(JSON.parse(JSON.stringify(k.snapshot())));
    expect(back.hasSeen('mira', -100, 40)).toBe(true);
    expect(back.hasSeen('mira', 100, 40)).toBe(false);
    expect(back.knows('bio-1')).toBe(true);
    // nothing saved yet: everything stays in the fog
    back.restore(null);
    expect(back.hasSeen('mira', -100, 40)).toBe(false);
  });
});
