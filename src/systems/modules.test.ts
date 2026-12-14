import { describe, expect, it } from 'vitest';
import { Inventory, INVENTORY } from './inventory';
import { clearOf, extraSlots, flatEnough, labHere, labPowered, Modules, scannerCovers, sheltered, withinRange, type PlacedModule } from './modules';
import type { Dir } from '../gen/vec';

const R = 4000;
const up: Dir = { x: 0, y: 0, z: 1 };
/** a point `metres` away from up along x (a small angle on the sphere) */
const away = (metres: number): Dir => ({ x: metres / R, y: 0, z: 1 });

describe('flat ground for a module', () => {
  it('accepts a level plain and refuses a slope or the water', () => {
    const level = () => 100;
    expect(flatEnough(level, up, R, null)).toBe(true);
    // a rise of 3 m over 12 m: too steep for a house
    const slope = (d: Dir) => 100 + d.x * R * 0.25;
    expect(flatEnough(slope, up, R, null)).toBe(false);
    // under the sea (the sea is at 0 m): refused
    expect(flatEnough(() => -2, up, R, 0)).toBe(false);
  });
});

describe('modules keep their distance', () => {
  it('refuses a place within CLEAR metres of a standing module, on the same body only', () => {
    const list: PlacedModule[] = [{ id: 'habitat', body: 'mira', dir: up }];
    expect(clearOf(list, 'mira', away(5), R)).toBe(false);
    expect(clearOf(list, 'mira', away(20), R)).toBe(true);
    expect(clearOf(list, 'dorn', away(5), R)).toBe(true);
  });
});

describe('module ranges and effects', () => {
  const radius = R;
  const habitat: PlacedModule = { id: 'habitat', body: 'dorn', dir: up };
  const power: PlacedModule = { id: 'energie', body: 'dorn', dir: away(30) };
  const lab: PlacedModule = { id: 'labor', body: 'dorn', dir: away(60) };

  it('the habitat shelters within its range, on its own body only', () => {
    expect(sheltered([habitat], 'dorn', away(20), radius)).toBeDefined();
    expect(sheltered([habitat], 'dorn', away(40), radius)).toBeUndefined();
    expect(sheltered([habitat], 'mira', away(5), radius)).toBeUndefined();
  });

  it('a lab works only with a power plant within 50 m', () => {
    expect(labPowered([lab], lab, radius)).toBe(false);
    expect(labPowered([power, lab], lab, radius)).toBe(true);
    const far: PlacedModule = { id: 'energie', body: 'dorn', dir: away(200) };
    expect(labPowered([far, lab], lab, radius)).toBe(false);
  });

  it('gives hints only in the range of a powered lab', () => {
    expect(labHere([power, lab], 'dorn', away(70), radius)).toBe(true);
    expect(labHere([lab], 'dorn', away(60), radius)).toBe(false);
  });

  it('the storage adds its slots while it stands', () => {
    expect(extraSlots([])).toBe(0);
    expect(extraSlots([{ id: 'lager', body: 'mira', dir: up }])).toBe(60);
    expect(withinRange([habitat], 'lager', 'mira', up, radius)).toBeUndefined();
  });
});

describe('placing and saving modules', () => {
  it('places a built module once, and refuses an unbuilt one or a second of its kind', () => {
    const m = new Modules();
    expect(m.place('habitat', false, 'mira', up)).toBe(false);
    expect(m.place('habitat', true, 'mira', up)).toBe(true);
    expect(m.place('habitat', true, 'mira', away(50))).toBe(false);
    expect(m.place('gibt-es-nicht', true, 'mira', up)).toBe(false);
    expect(m.has('habitat')).toBe(true);
    expect(m.on('mira')).toHaveLength(1);
  });

  it('saves and restores the placed modules, dropping unknown ones', () => {
    const m = new Modules();
    m.place('lager', true, 'mira', up);
    const copy = new Modules();
    copy.restore({
      saveVersion: 1,
      placed: [
        { id: 'lager', body: 'mira', dir: up },
        { id: 'lager', body: 'mira', dir: up },
        { id: 'alt', body: 'mira', dir: up },
      ],
    });
    expect(copy.all.map((x) => x.id)).toEqual(['lager']);
    expect(copy.snapshot().placed[0].dir).toEqual(up);
  });
});

describe('the storage grows the inventory', () => {
  it('adds slots, and keeps the stacks of the slots it cannot drop', () => {
    const inv = new Inventory();
    inv.setExtraSlots(60);
    expect(inv.stacks()).toHaveLength(INVENTORY.slots + 60);
    expect(inv.free).toBe(INVENTORY.slots + 60);
    inv.add('mineral', 1);
    inv.setExtraSlots(0);
    expect(inv.count('mineral')).toBe(1);
    expect(inv.stacks().length).toBeGreaterThanOrEqual(INVENTORY.slots);
  });
});

describe('the scanner station (Phase 7)', () => {
  // a powered station: a power plant 20 m away on the same body; the station stands at up
  const powered: PlacedModule[] = [
    { id: 'scanner', body: 'glas', dir: up },
    { id: 'energie', body: 'glas', dir: away(20) },
  ];

  it('covers the deposits within 500 m, and not beyond', () => {
    expect(scannerCovers(powered, 'glas', away(400), R)).toBe(true);
    expect(scannerCovers(powered, 'glas', away(600), R)).toBe(false);
  });

  it('shows nothing without a power plant near it, and on another body', () => {
    const unpowered: PlacedModule[] = [{ id: 'scanner', body: 'glas', dir: up }];
    expect(scannerCovers(unpowered, 'glas', away(100), R)).toBe(false);
    expect(scannerCovers(powered, 'dorn', away(100), R)).toBe(false);
  });
});
