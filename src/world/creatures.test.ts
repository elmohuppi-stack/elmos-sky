import { describe, expect, it } from 'vitest';
import { CREATURE, step, type CreatureContext } from './creatures';

const calm: CreatureContext = { shipDist: 500, shipLanded: false, walkerDist: 500, arrived: false };

describe('creatures: the state machines', () => {
  it('the visitor comes to a landed ship, stays, and goes away again', () => {
    let s = step('besucher', 'wandert', 2, 0.1, { ...calm, shipLanded: true, shipDist: 20 });
    expect(s.state).toBe('besucht');
    expect(s.timer).toBe(CREATURE.visitTime);
    s = step('besucher', 'besucht', 0.05, 0.1, { ...calm, shipLanded: true, shipDist: 5 });
    expect(s.state).toBe('geht');
  });

  it('the visitor does not come to a ship that is flying or far away', () => {
    expect(step('besucher', 'ruht', 2, 0.1, { ...calm, shipLanded: false, shipDist: 10 }).state).toBe('ruht');
    expect(step('besucher', 'ruht', 2, 0.1, { ...calm, shipLanded: true, shipDist: CREATURE.visitReach + 1 }).state).toBe('ruht');
  });

  it('the thief runs when the walker comes close, then rests', () => {
    let s = step('dieb', 'wandert', 2, 0.1, { ...calm, walkerDist: CREATURE.fleeReach - 1 });
    expect(s.state).toBe('flieht');
    s = step('dieb', 'flieht', 0.05, 0.1, calm);
    expect(s.state).toBe('ruht');
  });

  it('the thief keeps to wandering and resting when nobody is near', () => {
    expect(step('dieb', 'ruht', 0.05, 0.1, calm).state).toBe('wandert');
    expect(step('dieb', 'wandert', 0.05, 0.1, calm).state).toBe('ruht');
  });
});

describe('creatures: the snail (Phase 5b)', () => {
  it('wanders without keeping away from the walker', () => {
    const near: CreatureContext = { ...calm, walkerDist: 2 };
    expect(step('schnecke', 'ruht', 0, 0.1, near).state).toBe('wandert');
    expect(step('schnecke', 'wandert', 0, 0.1, near).state).toBe('ruht');
  });
});
