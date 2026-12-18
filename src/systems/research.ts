// The research station (Phase 5): which blueprints are built. Building pays the cost from the inventory at once.
// Effects are read by main.ts (the scanner's reach, the ship's start). Changes go to onChange (src/save/store.ts).
// No DOM, no Three.js.
import { BLUEPRINTS, blueprint, MILESTONES, type Blueprint } from '../data/research';
import type { ResourceId } from '../data/resources';
import type { Inventory } from './inventory';

/** the research as saved: the ids of the built blueprints */
export interface ResearchState {
  saveVersion: number;
  done: string[];
}

export class Research {
  private built: string[] = [];
  /** blueprints that count as built whatever the save game says (the mode Freiflug: the engine works); main.ts sets it */
  given: readonly string[] = [];
  onChange: () => void = () => {};

  has(id: string): boolean {
    return this.built.includes(id) || this.given.includes(id);
  }

  /** every cost is carried */
  affordable(b: Blueprint, inv: Inventory): boolean {
    return Object.entries(b.cost).every(([id, n]) => inv.count(id as ResourceId) >= (n ?? 0));
  }

  /** whether a codex entry is known; set by main.ts from the codex (a find scanned on another body) */
  known: (entry: string) => boolean = () => false;

  /** the blueprint's earlier one is built (or it needs none), and its codex entry is known (or it needs none) */
  ready(b: Blueprint): boolean {
    return (b.requires === undefined || this.has(b.requires)) && (b.needsEntry === undefined || this.known(b.needsEntry));
  }

  /** builds a blueprint if it is not built yet, its earlier one stands and its cost is carried: pays it, returns true */
  build(id: string, inv: Inventory): boolean {
    const b = blueprint(id);
    if (!b || this.has(id) || !this.ready(b) || !this.affordable(b, inv)) return false;
    for (const [res, n] of Object.entries(b.cost)) inv.remove(res as ResourceId, n ?? 0);
    this.built.push(id);
    this.onChange();
    return true;
  }

  /** the blueprints in the order of the station */
  get all(): readonly Blueprint[] {
    return BLUEPRINTS;
  }

  /** a milestone (no cost, e.g. the machine in the cave is on): kept like a built blueprint */
  unlock(id: string) {
    if (this.has(id) || !MILESTONES.includes(id)) return;
    this.built.push(id);
    this.onChange();
  }

  snapshot(): ResearchState {
    return { saveVersion: 1, done: [...this.built] };
  }

  restore(d: ResearchState) {
    const saved = Array.isArray(d?.done) ? d.done : [];
    this.built = saved.filter((id, i) => typeof id === 'string' && (blueprint(id) !== undefined || MILESTONES.includes(id)) && saved.indexOf(id) === i);
  }
}
