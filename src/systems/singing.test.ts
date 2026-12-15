import { describe, expect, it } from 'vitest';
import { Singing, SINGING } from './singing';

describe('singing in the deep (Plan 5.10)', () => {
  it('sings only deeper than the threshold, and not above the water', () => {
    const s = new Singing();
    expect(s.due(0, 0)).toBeNull();
    expect(s.due(100, SINGING.depth - 1)).toBeNull();
  });

  it('the first chord comes half a period after the dive, then one every period, from the sequence', () => {
    const s = new Singing();
    expect(s.due(0, 20)).toBeNull();
    expect(s.due(SINGING.every * 0.5 - 0.1, 20)).toBeNull();
    expect(s.due(SINGING.every * 0.5, 20)).toEqual(SINGING.chords[0]);
    expect(s.due(SINGING.every * 0.5 + 1, 20)).toBeNull();
    expect(s.due(SINGING.every * 1.5, 20)).toEqual(SINGING.chords[1]);
  });

  it('starts again after surfacing', () => {
    const s = new Singing();
    s.due(0, 20);
    s.due(SINGING.every * 0.5, 20);
    s.due(SINGING.every, 0);
    expect(s.due(SINGING.every + 1, 20)).toBeNull();
    expect(s.due(SINGING.every + 1 + SINGING.every * 0.5, 20)).toEqual(SINGING.chords[1]);
  });
});
