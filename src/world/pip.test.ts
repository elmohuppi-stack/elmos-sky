import { describe, expect, it } from 'vitest';
import { PIP_CREATURES } from '../data/creatures/pip';
import { SITES } from '../data/sites';
import { step as creatureStep, CREATURE } from './creatures';

const quiet = { shipDist: 1000, shipLanded: false, walkerDist: 1000, arrived: false };

describe('the companion of Pip (Plan 5.10)', () => {
  it('comes along when the walker is a little way off, and not when it is far away', () => {
    expect(creatureStep('begleiter', 'ruht', 2, 0.1, { ...quiet, walkerDist: 20 }).state).toBe('folgt');
    expect(creatureStep('begleiter', 'ruht', 2, 0.1, { ...quiet, walkerDist: CREATURE.followReach + 5 }).state).toBe('ruht');
  });

  it('stays near the walker once close enough, and does not run from it', () => {
    expect(creatureStep('begleiter', 'folgt', 0, 0.1, { ...quiet, walkerDist: CREATURE.followStop - 1 }).state).toBe('ruht');
    expect(creatureStep('begleiter', 'folgt', 0, 0.1, { ...quiet, walkerDist: 20 }).state).toBe('folgt');
    expect(creatureStep('begleiter', 'ruht', 2, 0.1, { ...quiet, walkerDist: 1 }).state).toBe('ruht');
  });

  it('lies on Pip, within 30 m of the Tiefland spawn place', () => {
    expect(SITES.pip.find((s) => s.id === 'pip-tiefland')).toBeDefined();
    for (const c of PIP_CREATURES) {
      expect(c.body).toBe('pip');
      expect(c.kind).toBe('begleiter');
      expect(Math.hypot(c.east, c.north)).toBeLessThan(30);
    }
  });
});
