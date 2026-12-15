import { describe, expect, it } from 'vitest';
import { MIRA_DEPOSITS } from '../data/deposits/mira';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { Deposits } from './deposits';

// Plan 5.11: the thief's hoard waits for its insight. Until it is drawn the deposit is hidden and cannot be aimed at.
describe('the thief hoard on Mira', () => {
  const ground = makeGround(MIRA, MIRA_SITES);
  const deposits = new Deposits(MIRA, ground, MIRA_DEPOSITS, MIRA_SITES);
  const hoard = deposits.list.filter((d) => d.data.after);

  it('the hoard is locked and hidden at first', () => {
    expect(hoard.length).toBe(3);
    for (const d of hoard) {
      expect(d.locked).toBe(true);
      expect(d.group.visible).toBe(false);
    }
  });

  it('the ordinary deposits are never locked', () => {
    for (const d of deposits.list.filter((x) => !x.data.after)) expect(d.locked).toBe(false);
  });

  it('the hoard opens once its insight is drawn, and closes again if it is not', () => {
    deposits.gate(['vermessen']);
    for (const d of hoard) {
      expect(d.locked).toBe(false);
      expect(d.group.visible).toBe(true);
    }
    deposits.gate([]);
    for (const d of hoard) expect(d.locked).toBe(true);
  });
});
