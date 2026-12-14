// The functional modules (Phase 6, GDD section 8): which ones stand on which body and where. Placement is refused
// on steep or wet ground and for a module that is not unlocked or already stands. The effects are plain questions
// asked by main.ts: is the walker sheltered by a habitat, is a lab powered, how many slots does the storage add.
// Changes go to onChange (main.ts saves them, src/save/store.ts). No DOM, no Three.js.
import { module as moduleData, MODULES } from '../data/modules';
import { chord, type Dir } from '../gen/vec';

/** one module as it stands: its id, the body, and the direction of its place on the body */
export interface PlacedModule {
  id: string;
  body: string;
  dir: Dir;
}

/** the modules as saved */
export interface ModulesState {
  saveVersion: number;
  placed: PlacedModule[];
}

/** the up direction of a place and two tangents to it (unit vectors): the frame a module stands in */
export function frameOf(dir: Dir): { up: Dir; t1: Dir; t2: Dir } {
  const l = Math.hypot(dir.x, dir.y, dir.z);
  const up = { x: dir.x / l, y: dir.y / l, z: dir.z / l };
  // the first tangent: up crossed with the axis it is least aligned with
  const ax = Math.abs(up.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
  const cx = { x: up.y * ax.z - up.z * ax.y, y: up.z * ax.x - up.x * ax.z, z: up.x * ax.y - up.y * ax.x };
  const cl = Math.hypot(cx.x, cx.y, cx.z);
  const t1 = { x: cx.x / cl, y: cx.y / cl, z: cx.z / cl };
  const t2 = { x: up.y * t1.z - up.z * t1.y, y: up.z * t1.x - up.x * t1.z, z: up.x * t1.y - up.y * t1.x };
  return { up, t1, t2 };
}

/** the point `metres` away from dir along a tangent t (unit vectors on a sphere of the given radius) */
function along(dir: Dir, t: Dir, metres: number, radius: number, sign: number): Dir {
  const k = (sign * metres) / radius;
  const x = dir.x + t.x * k, y = dir.y + t.y * k, z = dir.z + t.z * k;
  const l = Math.hypot(x, y, z);
  return { x: x / l, y: y / l, z: z / l };
}

/**
 * flat enough for a module: the ground at four points `reach` metres round the place (in both directions) stands
 * within `maxRise` metres of one another, and none of it lies under the sea (sea: the sea's height over the base
 * radius, null without sea). `height` is the ground's height over the base radius in a unit direction.
 */
export function flatEnough(
  height: (d: Dir) => number,
  dir: Dir,
  radius: number,
  sea: number | null,
  reach = 10,
  maxRise = 1,
): boolean {
  const { up, t1, t2 } = frameOf(dir);
  const points = [along(up, t1, reach, radius, 1), along(up, t1, reach, radius, -1), along(up, t2, reach, radius, 1), along(up, t2, reach, radius, -1), up];
  const heights = points.map((p) => height(p));
  if (sea !== null && heights.some((h) => h < sea + 0.5)) return false;
  return Math.max(...heights) - Math.min(...heights) <= maxRise;
}

/** where the walker and the ship stand when a habitat wakes them: `metres` from it along its first tangent (flat, see flatEnough) */
export function respawnDir(dir: Dir, radius: number, metres = 8): Dir {
  const { up, t1 } = frameOf(dir);
  return along(up, t1, metres, radius, 1);
}

/** the metres a new module keeps from every one that stands, so that two of them never share a place */
export const CLEAR = 12;

/** no module stands within CLEAR metres of the place on that body */
export function clearOf(list: readonly PlacedModule[], body: string, dir: Dir, radius: number): boolean {
  return !list.some((m) => m.body === body && chord(m.dir, dir, radius) < CLEAR);
}

/** a module of the kind stands within its range of the place, on the same body */
export function withinRange(list: readonly PlacedModule[], kind: string, body: string, dir: Dir, radius: number): PlacedModule | undefined {
  const range = moduleData(kind)?.range ?? 0;
  return list.find((m) => m.id === kind && m.body === body && chord(m.dir, dir, radius) <= range);
}

/** a lab works when a power plant stands within its reach (the power plant's range, which is the same 50 m) */
export function labPowered(list: readonly PlacedModule[], lab: PlacedModule, radius: number): boolean {
  const need = moduleData(lab.id)?.needs;
  if (!need) return true;
  return list.some((m) => m.id === need && m.body === lab.body && chord(m.dir, lab.dir, radius) <= (moduleData(need)?.range ?? 0));
}

/** whether the walker stands where a lab works: a powered lab within its range (it gives its hints there) */
export function labHere(list: readonly PlacedModule[], body: string, dir: Dir, radius: number): boolean {
  return list.some((m) => m.id === 'labor' && labPowered(list, m, radius) && m.body === body && chord(m.dir, dir, radius) <= (moduleData('labor')?.range ?? 0));
}

/** the habitat that shelters the walker here, if one stands within its range on the same body */
export function sheltered(list: readonly PlacedModule[], body: string, dir: Dir, radius: number): PlacedModule | undefined {
  return withinRange(list, 'habitat', body, dir, radius);
}

/** whether a powered scanner station on the body reaches the place (its range, the station needs a power plant near) */
export function scannerCovers(list: readonly PlacedModule[], body: string, dir: Dir, radius: number): boolean {
  return list.some((m) => m.id === 'scanner' && m.body === body && labPowered(list, m, radius) && chord(m.dir, dir, radius) <= (moduleData('scanner')?.range ?? 0));
}

/** the extra inventory slots the storage adds while it stands */
export function extraSlots(list: readonly PlacedModule[]): number {
  return list.reduce((sum, m) => sum + (moduleData(m.id)?.extraSlots ?? 0), 0);
}

export class Modules {
  private placed: PlacedModule[] = [];
  /** told of every change worth saving */
  onChange: () => void = () => {};

  /** every module that stands, on every body */
  get all(): readonly PlacedModule[] {
    return this.placed;
  }

  /** a module of this kind stands (one of each kind for now) */
  has(id: string): boolean {
    return this.placed.some((m) => m.id === id);
  }

  /** the modules that stand on a body */
  on(body: string): PlacedModule[] {
    return this.placed.filter((m) => m.body === body);
  }

  /**
   * places a module the research station has built, once, on a body: the caller has checked the ground (flatEnough).
   * False if the module is unknown, not unlocked (built) or already stands.
   */
  place(id: string, built: boolean, body: string, dir: Dir): boolean {
    if (!MODULES.some((m) => m.id === id) || !built || this.has(id)) return false;
    const l = Math.hypot(dir.x, dir.y, dir.z);
    this.placed.push({ id, body, dir: { x: dir.x / l, y: dir.y / l, z: dir.z / l } });
    this.onChange();
    return true;
  }

  snapshot(): ModulesState {
    return { saveVersion: 1, placed: this.placed.map((m) => ({ ...m, dir: { ...m.dir } })) };
  }

  /** takes a saved list; unknown modules and a second of one kind are dropped */
  restore(d: ModulesState) {
    const saved = Array.isArray(d?.placed) ? d.placed : [];
    this.placed = [];
    for (const m of saved) {
      if (!m || typeof m.id !== 'string' || typeof m.body !== 'string' || !moduleData(m.id) || this.has(m.id)) continue;
      if (typeof m.dir?.x !== 'number' || typeof m.dir?.y !== 'number' || typeof m.dir?.z !== 'number') continue;
      this.placed.push({ id: m.id, body: m.body, dir: { x: m.dir.x, y: m.dir.y, z: m.dir.z } });
    }
  }
}
