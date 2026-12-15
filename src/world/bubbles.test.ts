import { describe, expect, it } from 'vitest';
import { trailPoints } from './bubbles';
import { MIRA_BUBBLES } from '../data/bubbles';

describe('the bubble trail on Mira', () => {
  it('leads from the shallows down to the deepest place found, and gives nothing on dry or shallow ground', () => {
    // a pit 900 m east of the start, 12 m deep, the rest shallow
    const depthAt = (e: number, n: number) => (Math.hypot(e - 900, n) < 200 ? 12 : 0.2);
    const pts = trailPoints(depthAt, MIRA_BUBBLES.plants);
    expect(pts.length).toBeGreaterThan(0);
    for (const p of pts) expect(depthAt(p.east, p.north)).toBeGreaterThanOrEqual(MIRA_BUBBLES.deep);
    // the last plant is the nearest to the pit
    const last = pts[pts.length - 1];
    expect(Math.hypot(last.east - 900, last.north)).toBeLessThan(200);
    expect(trailPoints(() => 0, MIRA_BUBBLES.plants)).toEqual([]);
  });
});
