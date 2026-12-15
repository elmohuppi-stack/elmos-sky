import { describe, expect, it } from 'vitest';
import { DORN_CREATURES } from '../data/creatures/dorn';
import { DORN_REACTIVE } from '../data/reactive/dorn';
import { SITES } from '../data/sites';
import { DORN_FINDS } from '../data/finds/planets';
import { step as creatureStep, CREATURE } from './creatures';
import { step as plantStep } from './reactive';

const quiet = { shipDist: 1000, shipLanded: false, walkerDist: 1000, arrived: false };

describe('the animals of Dorn', () => {
  it('the lizard keeps away from the walker and runs', () => {
    const r = creatureStep('echse', 'ruht', 2, 0.1, { ...quiet, walkerDist: CREATURE.fleeReach - 1 });
    expect(r.state).toBe('flieht');
    expect(r.timer).toBe(CREATURE.fleeTime);
  });

  it('the sand beetle does not run from the walker: it stays in its wandering', () => {
    const r = creatureStep('skarabaeus', 'ruht', 2, 0.1, { ...quiet, walkerDist: 1 });
    expect(r.state).toBe('ruht');
    expect(r.timer).toBeCloseTo(1.9, 6);
  });

  it('the beetle wanders and rests like the snail, and stops only when its time is up', () => {
    const wander = creatureStep('skarabaeus', 'ruht', 0, 0.1, quiet);
    expect(wander.state).toBe('wandert');
    const rest = creatureStep('skarabaeus', 'wandert', 0, 0.1, quiet);
    expect(rest.state).toBe('ruht');
  });

  it('every animal and plant of Dorn lies on Dorn, within 30 m of the Tiefland spawn place', () => {
    const tiefland = SITES.dorn.find((s) => s.id === 'dorn-tiefland')!;
    expect(tiefland).toBeDefined();
    for (const c of DORN_CREATURES) {
      expect(c.body).toBe('dorn');
      expect(Math.hypot(c.east, c.north)).toBeLessThan(30);
    }
    for (const r of DORN_REACTIVE) {
      expect(r.body).toBe('dorn');
      expect(Math.hypot(r.east, r.north)).toBeLessThan(30);
    }
  });
});

describe('the desert flower', () => {
  it('opens in the sun and closes when it is no longer warm (Plan 5.4: not the scan pulse)', () => {
    const open = plantStep('wuestenblume', 'zu', 0, 0.1, { walkerNear: false, pinged: false, warm: true });
    expect(open.state).toBe('offen');
    const closed = plantStep('wuestenblume', 'offen', 0.05, 0.1, { walkerNear: false, pinged: false, warm: false });
    expect(closed.state).toBe('zu');
  });
});

describe('the heat crystal of Dorn (Phase 7)', () => {
  it('lies within 30 m of the Tiefland start, so the walker finds it there', () => {
    const tiefland = SITES.dorn.find((s) => s.id === 'dorn-tiefland')!;
    const f = DORN_FINDS.find((x) => x.entry === 'waermekristall')!;
    expect(f).toBeDefined();
    const dot = tiefland.dir.x * f.dir.x + tiefland.dir.y * f.dir.y + tiefland.dir.z * f.dir.z;
    const metres = Math.acos(Math.min(1, dot)) * 4000;
    expect(metres).toBeLessThan(30);
  });
});
