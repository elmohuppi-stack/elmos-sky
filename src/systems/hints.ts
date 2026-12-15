// Brummel's hints for a stuck player (Plan 4.10): when the open question has stood for a while without progress,
// the hints come in three steps, each one a little more concrete: the place, what the player has seen, and how the
// pieces belong together. Each step comes once, and the clock starts again with every new entry or conclusion.
// No DOM, no Three.js.
export class HintClock {
  private since = 0;
  private last = 0;
  private stage = 0;

  /** `after`: ms without progress before the first step; `every`: ms between the next steps */
  constructor(readonly stages = 3, private after = 240_000, private every = 180_000) {}

  /** progress was made (a new entry, a conclusion, a guess): the clock starts again */
  reset(now: number) {
    this.since = now;
    this.last = now;
    this.stage = 0;
  }

  /** the step to show now (1..stages), or 0; only while a question is open */
  tick(now: number, open: boolean): number {
    if (!open || this.stage >= this.stages) return 0;
    const due = this.stage === 0 ? this.since + this.after : this.last + this.every;
    if (now < due) return 0;
    this.stage++;
    this.last = now;
    return this.stage;
  }
}
