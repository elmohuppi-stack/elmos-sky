import { describe, expect, it } from 'vitest';
import { MIRA_WEG } from '../data/weg';
import { MIRA_FINDS } from '../data/finds/mira';
import { MIRA_CAVE } from '../data/cave/mira';
import { along, sunLow } from './weg';

const len = (d: { x: number; y: number; z: number }) => Math.hypot(d.x, d.y, d.z);

describe('the path on Mira', () => {
  it('runs from the cave to the survey point, stones on the sphere, both ends included', () => {
    const survey = MIRA_FINDS.find((f) => f.id === MIRA_WEG.to)!;
    expect(survey).toBeDefined();
    expect(MIRA_CAVE.some((c) => c.body === MIRA_WEG.body)).toBe(true);
    const from = { x: 1, y: 0, z: 0 };
    const stones = along(from, survey.dir, MIRA_WEG.stones);
    expect(stones).toHaveLength(MIRA_WEG.stones);
    for (const s of stones) expect(len(s)).toBeCloseTo(1, 9);
    expect(stones[0]).toEqual(from);
    expect(stones[stones.length - 1].x).toBeCloseTo(survey.dir.x, 9);
  });

  it('the stones lie in the sun only low over the horizon', () => {
    const up = { x: 0, y: 1, z: 0 };
    const [lo, hi] = MIRA_WEG.window;
    expect(sunLow(up, { x: 0, y: 1, z: 0 }, MIRA_WEG.window)).toBe(false); // noon
    expect(sunLow(up, { x: 1, y: 0.05, z: 0 }, MIRA_WEG.window)).toBe(true); // dawn
    expect(sunLow(up, { x: 0, y: -1, z: 0 }, MIRA_WEG.window)).toBe(false); // night
    expect(lo).toBeLessThan(hi);
  });
});
