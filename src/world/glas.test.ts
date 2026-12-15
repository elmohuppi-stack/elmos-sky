import { describe, expect, it } from 'vitest';
import { GLAS_CREATURES } from '../data/creatures/glas';
import { GLAS_REACTIVE } from '../data/reactive/glas';
import { GLAS_DEPOSITS } from '../data/deposits/glas';
import { HAZARDS } from '../data/hazards';
import { BLUEPRINTS } from '../data/research';
import { MODULES } from '../data/modules';
import { SITES } from '../data/sites';
import { step as creatureStep, CREATURE } from './creatures';
import { step as plantStep } from './reactive';

const quiet = { shipDist: 1000, shipLanded: false, walkerDist: 1000, arrived: false };

describe('the animals of Glas', () => {
  it('the penguin keeps away from the walker and waddles off', () => {
    const r = creatureStep('pinguin', 'ruht', 2, 0.1, { ...quiet, walkerDist: CREATURE.fleeReach - 1 });
    expect(r.state).toBe('flieht');
    expect(r.timer).toBe(CREATURE.fleeTime);
  });

  it('the ice beetle does not run from the walker: it keeps to its wandering, like the sand beetle', () => {
    const r = creatureStep('eiskaefer', 'ruht', 2, 0.1, { ...quiet, walkerDist: 1 });
    expect(r.state).toBe('ruht');
    expect(r.timer).toBeCloseTo(1.9, 6);
    const wander = creatureStep('eiskaefer', 'ruht', 0, 0.1, quiet);
    expect(wander.state).toBe('wandert');
  });

  it('the seal wanders and does not run from the walker', () => {
    const r = creatureStep('robbe', 'ruht', 0, 0.1, { ...quiet, walkerDist: 1 });
    expect(r.state).toBe('wandert');
  });

  it('the ice raven wanders and does not run from the walker', () => {
    const r = creatureStep('eisrabe', 'ruht', 0, 0.1, { ...quiet, walkerDist: 1 });
    expect(r.state).toBe('wandert');
  });

  it('the glass crab is the crab of Mira as a variant, and keeps away from the walker like it (Plan 5.2)', () => {
    const glass = GLAS_CREATURES.find((c) => c.variant === 'glas');
    expect(glass?.kind).toBe('krebs');
    expect(glass?.body).toBe('glas');
    const r = creatureStep('krebs', 'ruht', 2, 0.1, { ...quiet, walkerDist: CREATURE.fleeReach - 1 });
    expect(r.state).toBe('flieht');
  });

  it('every animal of Glas lies on Glas, within 30 m of the Tiefland spawn place', () => {
    expect(SITES.glas.find((s) => s.id === 'glas-tiefland')).toBeDefined();
    for (const c of GLAS_CREATURES) {
      expect(c.body).toBe('glas');
      expect(Math.hypot(c.east, c.north)).toBeLessThan(30);
    }
  });
});

describe('the ice bloom', () => {
  it('opens when the ground is shaken by a landing, and closes again (Plan 5.4: not the scan pulse)', () => {
    const open = plantStep('frostblume', 'zu', 0, 0.1, { walkerNear: false, pinged: false, shaken: true });
    expect(open.state).toBe('offen');
    const closed = plantStep('frostblume', 'offen', 0.05, 0.1, { walkerNear: false, pinged: false, shaken: false });
    expect(closed.state).toBe('zu');
  });

  it('every ice bloom lies on Glas, within 30 m of the Tiefland spawn place', () => {
    for (const r of GLAS_REACTIVE) {
      expect(r.body).toBe('glas');
      expect(Math.hypot(r.east, r.north)).toBeLessThan(30);
    }
  });
});

describe('the cold of Glas', () => {
  it('is protected by a blueprint that the station can build', () => {
    const b = BLUEPRINTS.find((x) => x.id === HAZARDS.cold.protection);
    expect(b).toBeDefined();
    expect(HAZARDS.cold.planet).toBe('glas');
    expect(HAZARDS.cold.seconds).toBeGreaterThan(0);
  });
});

describe('the deposits of Glas', () => {
  it('lie on the level ground within 15 m of the Tiefland spawn place', () => {
    for (const d of GLAS_DEPOSITS) {
      expect(d.body).toBe('glas');
      expect(Math.hypot(d.east, d.north)).toBeLessThan(15);
    }
  });
});

describe('the landing platform of Glas (Phase 7)', () => {
  it('is a module the station can build, with a blueprint of the same id', () => {
    expect(MODULES.some((m) => m.id === 'landeplattform')).toBe(true);
    expect(BLUEPRINTS.some((b) => b.id === 'landeplattform')).toBe(true);
  });
});
