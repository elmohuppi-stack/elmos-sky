import { describe, expect, it } from 'vitest';
import { CODEX_ENTRIES } from '../codex';
import { PLANETS } from '../planets';
import { PLANET_FINDS } from './planets';

describe('finds on the planets with ground', () => {
  for (const [body, finds] of Object.entries(PLANET_FINDS)) {
    it(`${body}: every find stands for a codex entry and lies on the planet`, () => {
      expect(finds.length).toBeGreaterThanOrEqual(2);
      for (const f of finds) {
        expect(f.body).toBe(body);
        expect(CODEX_ENTRIES.some((e) => e.id === f.entry)).toBe(true);
        const len = Math.hypot(f.dir.x, f.dir.y, f.dir.z);
        expect(Math.abs(len - 1)).toBeLessThan(0.05);
      }
    });
    it(`${body}: the planet exists`, () => {
      expect(PLANETS[body]).toBeDefined();
    });
  }
});
