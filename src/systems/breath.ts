// Breath under water (Phase 5b): the air lasts a while with the head under the surface. Without diving gear it is
// short, Tauchgerät I and II make it longer (research.ts). Empty, the swimmer is pulled up (main.ts, the jump
// key held for it). Above the surface the air comes back quickly. No DOM, no Three.js.

export const BREATH = {
  /** seconds of air by gear: none, Tauchgerät I, Tauchgerät II */
  base: 15,
  gear1: 60,
  gear2: 150,
  /** seconds of air regained per second above the surface */
  refill: 6,
};

/** the capacity the research gives (has: whether a blueprint is built) */
export function breathCapacity(has: (id: string) => boolean): number {
  if (has('tauchgeraet-2')) return BREATH.gear2;
  if (has('tauchgeraet-1')) return BREATH.gear1;
  return BREATH.base;
}

export class Breath {
  max = BREATH.base;
  /** seconds of air left */
  air = BREATH.base;

  /** every frame: with the head under the surface the air runs out, above it comes back; empty tells the swimmer to rise */
  update(dt: number, headUnder: boolean): { empty: boolean } {
    if (!headUnder) {
      this.air = Math.min(this.max, this.air + dt * BREATH.refill);
      return { empty: false };
    }
    this.air = Math.max(0, this.air - dt);
    return { empty: this.air <= 0 };
  }
}
