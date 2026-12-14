// The signal receiver in the ship (Phase 6, GDD section 7): a dial from 0 to 100 that is tuned by hand, and the
// nose of the ship that is turned towards a signal source. A source answers loud and clear when both fit; held
// that way for a moment, it is locked and found. The reach is for the sound only. No DOM, no Three.js.

/** the values of the receiver (the dial, the aim and the lock); the same for every source */
export const RECEIVER = {
  /** the dial's range and where it starts */
  min: 0,
  max: 100,
  start: 50,
  /** dial units per second while a key is held */
  rate: 14,
  /** how far off the dial may be before a source is silent, in dial units */
  width: 7,
  /** the cosine of the angle at which the aim stops reaching a source (0.3 is about 72°) */
  cone: 0.3,
  /** metres: beyond it nothing is heard (the level is faded from half this distance on) */
  reach: 400,
  /** the level that has to hold for a source to lock */
  lockAt: 0.7,
  /** seconds the level has to hold */
  dwell: 1.5,
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * how well one source comes in, 0..1: the tuning (the dial on its frequency) times the aim (the nose at it). Zero out
 * of reach. Pure: the distance is in metres, cosAim is the cosine of the angle between the nose and the source.
 */
export function levelOf(dial: number, freq: number, dist: number, cosAim: number): number {
  if (dist > RECEIVER.reach) return 0;
  const tuned = clamp01(1 - Math.abs(dial - freq) / RECEIVER.width);
  const aimed = clamp01((cosAim - RECEIVER.cone) / (1 - RECEIVER.cone));
  return tuned * aimed;
}

/** the loudness the player hears: the level, a little less far off */
export function loudness(level: number, dist: number): number {
  return level * (1 - 0.5 * clamp01(dist / RECEIVER.reach));
}

export interface Source {
  id: string;
  freq: number;
  /** metres from the ship */
  dist: number;
  /** cosine of the angle between the ship's nose and the source */
  cosAim: number;
}

export class Receiver {
  /** the dial, 0..100 */
  dial = RECEIVER.start;
  /** how long the best source has held its level (s) */
  private held = 0;
  private lockedOn: string | null = null;

  /** the dial moves while a key is held: dir -1, 0 or 1 */
  tune(dt: number, dir: number) {
    this.dial = Math.min(RECEIVER.max, Math.max(RECEIVER.min, this.dial + dir * RECEIVER.rate * dt));
  }

  /**
   * every frame: the strongest source in reach, and whether it has just locked. A source locks once its level
   * has held for the dwell time; the lock is reported once, and the source has to be lost before it can lock again.
   */
  update(dt: number, sources: readonly Source[]): { best: { id: string; level: number; loud: number } | null; locked: string | null } {
    let best: { id: string; level: number; loud: number } | null = null;
    for (const s of sources) {
      const level = levelOf(this.dial, s.freq, s.dist, s.cosAim);
      if (level > 0 && (!best || level > best.level)) best = { id: s.id, level, loud: loudness(level, s.dist) };
    }
    if (!best || best.level < RECEIVER.lockAt) {
      this.held = 0;
      this.lockedOn = null;
      return { best, locked: null };
    }
    if (best.id !== this.lockedOn) this.held = 0;
    this.lockedOn = best.id;
    this.held += dt;
    if (this.held >= RECEIVER.dwell) {
      this.held = -Infinity;
      return { best, locked: best.id };
    }
    return { best, locked: null };
  }

  /** the lock is gone (the ship has landed or left the place): the next lock starts from nothing */
  reset() {
    this.held = 0;
    this.lockedOn = null;
  }
}
