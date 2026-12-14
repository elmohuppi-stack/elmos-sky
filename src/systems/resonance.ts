// The resonance field on Glas (ROADMAP Phase 7, GDD section 10): four crystals on a ring. A scan pulse that comes
// close enough rings one of them, and it rings in the right order, the field answers. A wrong crystal, or too long a
// pause between two, starts the order again. Pure: no DOM, no Three.js; the crystals and the pulse come from main.ts.

/** what one ring did: the next one of the order, a wrong one, the last one (the field answers), or nothing (solved) */
export type Ring = 'ok' | 'falsch' | 'fertig' | 'ruhe';

export class Resonance {
  /** how many of the order are rung so far */
  private done = 0;
  /** seconds left for the next ring before the order starts again (only while an order is under way) */
  private left = 0;
  private solved = false;

  /**
   * order: the crystals' numbers in the order they must ring. window: seconds the next ring may take (s).
   */
  constructor(private order: readonly number[], private window: number) {}

  /** how far the order is, 0..1 (the view can show it) */
  get progress(): number {
    return this.done / this.order.length;
  }

  get isSolved(): boolean {
    return this.solved;
  }

  /** every frame: the pause between two rings runs out, and the order starts again */
  update(dt: number) {
    if (this.done === 0 || this.solved) return;
    this.left -= dt;
    if (this.left <= 0) this.done = 0;
  }

  /** the crystal k rings */
  ring(k: number): Ring {
    if (this.solved) return 'ruhe';
    if (k === this.order[this.done]) {
      this.done++;
      if (this.done === this.order.length) {
        this.solved = true;
        return 'fertig';
      }
      this.left = this.window;
      return 'ok';
    }
    // a wrong crystal starts the order again; the crystal may be the first of it, and then it counts
    this.done = 0;
    this.left = 0;
    if (k === this.order[0]) {
      this.done = 1;
      this.left = this.window;
    }
    return 'falsch';
  }

  /** nearest crystal within reach of the pulse's origin, or null. distances in metres, one per crystal. */
  static near(dists: readonly number[], reach: number): number | null {
    let best: number | null = null;
    let bestD = reach;
    dists.forEach((d, i) => {
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    return best;
  }
}
