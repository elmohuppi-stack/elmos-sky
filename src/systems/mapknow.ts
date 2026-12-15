// What the planet map may show (Plan 2.1, GDD 4 "Karten und Marker"): the ground the player has seen, in cells
// of CELL metres round the start site, and the deposits the scan pulse (or the tool) has found. The map draws
// fog over the rest and leaves out what is not found. Pure: no DOM, no Three.js; main.ts tells it what was seen.

export const MAPKNOW = {
  /** size of a cell of the fog, metres */
  cell: 20,
  /** how far the map reaches from the start site, metres, to each side (ui/planetmap.ts shows the same) */
  half: 700,
};

/** cells per side of the grid */
const SIDE = Math.ceil((2 * MAPKNOW.half) / MAPKNOW.cell);

export interface MapKnowState {
  saveVersion: number;
  /** body id -> indices of the cells seen */
  seen: Record<string, number[]>;
  /** ids of the deposits found */
  found: string[];
}

/** the cell of a map point (metres east and north of the start site), or -1 outside the map */
export function cellOf(x: number, y: number): number {
  const i = Math.floor((x + MAPKNOW.half) / MAPKNOW.cell), j = Math.floor((y + MAPKNOW.half) / MAPKNOW.cell);
  if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) return -1;
  return j * SIDE + i;
}

export class MapKnowledge {
  private seen = new Map<string, Set<number>>();
  private found = new Set<string>();
  /** told of every change worth saving */
  onChange: () => void = () => {};

  /** cells per side, for drawing the fog */
  static readonly side = SIDE;

  /** the player saw everything within radius metres of the point (x east, y north); true if a cell was new */
  see(body: string, x: number, y: number, radius: number): boolean {
    let set = this.seen.get(body);
    if (!set) this.seen.set(body, (set = new Set()));
    const c = MAPKNOW.cell, r2 = radius * radius;
    let added = false;
    const i0 = Math.floor((x - radius + MAPKNOW.half) / c), i1 = Math.floor((x + radius + MAPKNOW.half) / c);
    const j0 = Math.floor((y - radius + MAPKNOW.half) / c), j1 = Math.floor((y + radius + MAPKNOW.half) / c);
    for (let j = Math.max(0, j0); j <= Math.min(SIDE - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(SIDE - 1, i1); i++) {
        // the middle of the cell counts
        const dx = -MAPKNOW.half + (i + 0.5) * c - x, dy = -MAPKNOW.half + (j + 0.5) * c - y;
        if (dx * dx + dy * dy > r2) continue;
        const k = j * SIDE + i;
        if (!set.has(k)) {
          set.add(k);
          added = true;
        }
      }
    }
    if (added) this.onChange();
    return added;
  }

  /** the player has seen the cell of this point */
  hasSeen(body: string, x: number, y: number): boolean {
    const k = cellOf(x, y);
    return k >= 0 && (this.seen.get(body)?.has(k) ?? false);
  }

  /** whether the cell (column i, row j from the south-west) is seen */
  cellSeen(body: string, i: number, j: number): boolean {
    return this.seen.get(body)?.has(j * SIDE + i) ?? false;
  }

  /** a deposit was found (the scan ring passed it, or it was mined); true the first time */
  find(id: string): boolean {
    if (this.found.has(id)) return false;
    this.found.add(id);
    this.onChange();
    return true;
  }

  knows(id: string): boolean {
    return this.found.has(id);
  }

  snapshot(): MapKnowState {
    const seen: Record<string, number[]> = {};
    for (const [b, s] of this.seen) seen[b] = [...s].sort((a, z) => a - z);
    return { saveVersion: 1, seen, found: [...this.found].sort() };
  }

  /** the state as saved; an unknown shape leaves everything unseen */
  restore(d: MapKnowState | null) {
    this.seen.clear();
    this.found.clear();
    if (!d) return;
    for (const [b, cells] of Object.entries(d.seen ?? {})) {
      if (Array.isArray(cells)) this.seen.set(b, new Set(cells.filter((k) => Number.isInteger(k) && k >= 0 && k < SIDE * SIDE)));
    }
    for (const id of d.found ?? []) if (typeof id === 'string') this.found.add(id);
  }
}
