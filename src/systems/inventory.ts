// The inventory (GDD, section 6): 16 slots, each holds one kind of resource up to a stack size. Taking more
// than fits gives back what did not fit, so nothing is lost silently. Changes go to onChange (main.ts saves
// them, src/save/store.ts). No DOM, no Three.js.
import type { ResourceId } from '../data/resources';

export const INVENTORY = {
  slots: 16,
  stack: 20,
};

export interface Stack {
  id: ResourceId;
  n: number;
}

/** the inventory as saved */
export interface InventoryState {
  saveVersion: number;
  slots: (Stack | null)[];
  /** the tool (version 2); missing in version 1, where the player has it from the start */
  tool?: boolean;
}

export class Inventory {
  private slots: (Stack | null)[] = Array.from({ length: INVENTORY.slots }, () => null);
  /** told of every change worth saving */
  onChange: () => void = () => {};
  /**
   * the tool (Phase 5): an item of its own, not a resource. Mining needs it in hand; it takes no slot. The player
   * starts with it, so nothing is lost by it yet.
   */
  tool = true;

  /** whether the tool is carried: the mining checks it, the inventory view shows it */
  hasTool(): boolean {
    return this.tool;
  }

  /** how many of a resource are carried, in all slots */
  count(id: ResourceId): number {
    return this.slots.reduce((sum, s) => sum + (s && s.id === id ? s.n : 0), 0);
  }

  /**
   * puts n of a resource in: first into the stacks of that kind, then into empty slots. Returns how many did not
   * fit (0 when all of them went in).
   */
  add(id: ResourceId, n = 1): number {
    let left = n;
    for (const s of this.slots) {
      if (left <= 0) break;
      if (s && s.id === id && s.n < INVENTORY.stack) {
        const put = Math.min(left, INVENTORY.stack - s.n);
        s.n += put;
        left -= put;
      }
    }
    for (let i = 0; i < this.slots.length && left > 0; i++) {
      if (this.slots[i]) continue;
      const put = Math.min(left, INVENTORY.stack);
      this.slots[i] = { id, n: put };
      left -= put;
    }
    if (left < n) this.onChange();
    return left;
  }

  /** takes n of a resource out, if all of them are carried; true if they were */
  remove(id: ResourceId, n = 1): boolean {
    if (this.count(id) < n) return false;
    let left = n;
    for (let i = this.slots.length - 1; i >= 0 && left > 0; i--) {
      const s = this.slots[i];
      if (!s || s.id !== id) continue;
      const take = Math.min(left, s.n);
      s.n -= take;
      left -= take;
      if (s.n === 0) this.slots[i] = null;
    }
    this.onChange();
    return true;
  }

  /** how many more of a resource fit: the room in its stacks and in the empty slots */
  room(id: ResourceId): number {
    const stacks = this.slots.reduce((sum, s) => sum + (s && s.id === id ? INVENTORY.stack - s.n : 0), 0);
    return stacks + this.free * INVENTORY.stack;
  }

  /**
   * the slots the storage adds (Phase 6, the Lager): the array grows to base + extra. Shrinking only drops empty
   * slots from the end; a slot that still holds something stays, so nothing is lost when a storage goes.
   */
  setExtraSlots(extra: number) {
    const want = INVENTORY.slots + Math.max(0, extra);
    while (this.slots.length < want) this.slots.push(null);
    while (this.slots.length > want && this.slots.length > INVENTORY.slots && !this.slots[this.slots.length - 1]) this.slots.pop();
    this.onChange();
  }

  /** the slots in order, for the view: a copy, null where a slot is empty */
  stacks(): (Stack | null)[] {
    return this.slots.map((s) => (s ? { ...s } : null));
  }

  /** free slots (a slot that holds nothing is free, a stack that is not full is not counted) */
  get free(): number {
    return this.slots.filter((s) => !s).length;
  }

  snapshot(): InventoryState {
    return { saveVersion: 2, slots: this.slots.map((s) => (s ? { ...s } : null)), tool: this.tool };
  }

  /** takes a saved inventory; anything that does not fit the current rules is dropped */
  restore(d: InventoryState) {
    const saved = Array.isArray(d?.slots) ? d.slots : [];
    // the storage's slots come back with the saved list; the modules say how many they should be
    this.slots = Array.from({ length: Math.max(INVENTORY.slots, saved.length) }, (_, i) => {
      const s = saved[i];
      if (!s || typeof s.n !== 'number' || s.n <= 0) return null;
      return { id: s.id, n: Math.min(INVENTORY.stack, Math.floor(s.n)) };
    });
    this.tool = d?.tool !== false;
  }
}
