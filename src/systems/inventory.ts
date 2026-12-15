// The inventory (GDD, section 6; Plan 5.6): three counters, one per resource, and the tool. No slots and no stack
// size: what the tool mines is counted, and the storage module (Lager) and the cargo hold are gone. Older saves are
// read: version 2 (16 slots with stacks) is summed up into the counters. Changes go to onChange (main.ts saves
// them, src/save/store.ts). No DOM, no Three.js.
import { RESOURCES, type ResourceId } from '../data/resources';

/** the counters as saved (version 3); version 2 saved slots, which restore sums up */
export type Counts = Record<ResourceId, number>;

export interface Stack {
  id: ResourceId;
  n: number;
}

/** the inventory as saved */
export interface InventoryState {
  saveVersion: number;
  /** version 3: how many of each resource */
  counts?: Partial<Counts>;
  /** version 2: the slots, each one stack of one kind; summed up on restore */
  slots?: (Stack | null)[];
  /** the tool (version 2); missing in version 1, where the player has it from the start */
  tool?: boolean;
}

const EMPTY = (): Counts => ({ mineral: 0, bio: 0, kristall: 0 });

export class Inventory {
  private counts: Counts = EMPTY();
  /** told of every change worth saving */
  onChange: () => void = () => {};
  /**
   * the tool (Phase 5): an item of its own, not a resource. Mining needs it in hand. The player starts with it, so
   * nothing is lost by it yet.
   */
  tool = true;

  /** whether the tool is carried: the mining checks it, the inventory view shows it */
  hasTool(): boolean {
    return this.tool;
  }

  /** how many of a resource are carried */
  count(id: ResourceId): number {
    return this.counts[id] ?? 0;
  }

  /** puts n of a resource in. There is no limit any more; returns 0 (nothing is given back) */
  add(id: ResourceId, n = 1): number {
    if (n <= 0) return 0;
    this.counts[id] = this.count(id) + n;
    this.onChange();
    return 0;
  }

  /** takes n of a resource out, if all of them are carried; true if they were */
  remove(id: ResourceId, n = 1): boolean {
    if (this.count(id) < n) return false;
    this.counts[id] -= n;
    this.onChange();
    return true;
  }

  /** every resource with its count, in the order of data/resources.ts: a copy for the view */
  list(): { id: ResourceId; n: number }[] {
    return RESOURCES.map((r) => ({ id: r.id, n: this.count(r.id) }));
  }

  snapshot(): InventoryState {
    return { saveVersion: 3, counts: { ...this.counts }, tool: this.tool };
  }

  /** takes a saved inventory: counters (version 3) or slots (version 2 and older, summed up) */
  restore(d: InventoryState) {
    const next = EMPTY();
    if (d?.counts && typeof d.counts === 'object') {
      for (const r of RESOURCES) {
        const n = d.counts[r.id];
        if (typeof n === 'number' && n > 0) next[r.id] = Math.floor(n);
      }
    } else if (Array.isArray(d?.slots)) {
      for (const s of d.slots) {
        if (!s || typeof s.n !== 'number' || s.n <= 0 || !(s.id in next)) continue;
        next[s.id] += Math.floor(s.n);
      }
    }
    this.counts = next;
    this.tool = d?.tool !== false;
  }
}
