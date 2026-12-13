import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA_DEPOSITS } from '../data/deposits/mira';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { DEPOSIT, Deposits } from './deposits';

const start = MIRA_SITES.find((s) => s.kind === 'start')!;

describe('deposits on Mira', () => {
  for (const radius of [2500, MIRA.radius, 20000]) {
    const p = { ...MIRA, radius };
    const ground = makeGround(p, MIRA_SITES);
    const deposits = new Deposits(p, ground, MIRA_DEPOSITS, MIRA_SITES);
    const startPos = new Vector3(start.dir.x, start.dir.y, start.dir.z).normalize().multiplyScalar(radius + ground.height(start.dir));

    it(`every deposit lies near the start site, on the ground (radius ${radius} m)`, () => {
      expect(deposits.list.length).toBe(MIRA_DEPOSITS.length);
      for (const d of deposits.list) {
        // in the flat ground round the start site: within 30 m of it, measured on the ground
        expect(d.pos.distanceTo(startPos)).toBeLessThan(35);
        expect(d.pos.length() - radius).toBeCloseTo(ground.height({ x: d.pos.x / d.pos.length(), y: d.pos.y / d.pos.length(), z: d.pos.z / d.pos.length() }), 6);
      }
    });

    it(`holding B on a ready deposit mines one unit, then it is empty until it regrows (radius ${radius} m)`, () => {
      const d = deposits.list[0];
      expect(deposits.work(d, true, 0.5)).toBeNull();
      expect(deposits.progress).toBeCloseTo(0.5 / DEPOSIT.mineTime, 6);
      expect(deposits.work(d, true, DEPOSIT.mineTime)).toBe(d.data.resource);
      // empty: nothing more, however long B is held
      expect(deposits.work(d, true, 10)).toBeNull();
      deposits.update(DEPOSIT.regrow / 2);
      expect(d.wait).toBeCloseTo(DEPOSIT.regrow / 2, 6);
      deposits.update(DEPOSIT.regrow);
      expect(d.wait).toBe(0);
      expect(d.group.scale.x).toBe(1);
    });

    it(`letting go of B starts the mining again (radius ${radius} m)`, () => {
      const d = deposits.list[1];
      deposits.work(d, true, DEPOSIT.mineTime / 2);
      expect(deposits.work(d, false, 0.1)).toBeNull();
      expect(deposits.progress).toBe(0);
    });

    it(`aim finds a deposit within reach that is straight ahead (radius ${radius} m)`, () => {
      const d = deposits.list[2];
      const up = d.pos.clone().normalize();
      const eye = d.pos.clone().addScaledVector(up, 1.7);
      const fwd = d.pos.clone().sub(eye).normalize();
      expect(deposits.aim(d.pos, eye, fwd)).toBe(d);
      // behind the back: none
      expect(deposits.aim(d.pos, eye, fwd.clone().negate())).toBeNull();
    });
  }
});

describe('deposits: the empty ones are saved by their wall-clock time (Phase 5)', () => {
  it('keeps an empty deposit empty until its time, and not after', () => {
    const g = makeGround(MIRA, MIRA_SITES);
    const d = new Deposits(MIRA, g, MIRA_DEPOSITS, MIRA_SITES);
    const first = d.list[0];
    first.wait = DEPOSIT.regrow;
    const now = 1_000_000;
    const saved = d.readyTimes(now);
    expect(saved[first.data.id]).toBe(now + DEPOSIT.regrow * 1000);

    const later = new Deposits(MIRA, g, MIRA_DEPOSITS, MIRA_SITES);
    later.restoreReady(saved, now + 10_000);
    expect(later.list[0].wait).toBeCloseTo(DEPOSIT.regrow - 10, 6);

    const much = new Deposits(MIRA, g, MIRA_DEPOSITS, MIRA_SITES);
    much.restoreReady(saved, now + (DEPOSIT.regrow + 5) * 1000);
    expect(much.list[0].wait).toBe(0);
  });
});
