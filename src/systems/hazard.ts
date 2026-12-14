// A protection that runs down in a hazard zone (Phase 6, GDD section 5): the heat on Dorn by day, later spores and
// the sandstorm. While exposed the shield drains; empty, the caller sends the walker back to the ship. Outside it
// refills. No DOM, no Three.js; the same idea as the air under water (breath.ts).

export class Shield {
  /** seconds of protection left */
  left: number;

  constructor(readonly max: number, readonly refill: number) {
    this.left = max;
  }

  /** every frame: exposed runs the shield down, otherwise it refills; empty tells the caller to send the walker back */
  update(dt: number, exposed: boolean): { empty: boolean } {
    if (!exposed) {
      this.left = Math.min(this.max, this.left + dt * this.refill);
      return { empty: false };
    }
    this.left = Math.max(0, this.left - dt);
    return { empty: this.left <= 0 };
  }

  /** full again, after the walker has been sent back */
  reset() {
    this.left = this.max;
  }
}

/** the walker is in the zone when the sun stands high enough over the ground there and nothing protects them */
export function heatExposed(sunHeight: number, sunFrom: number, protectedBy: boolean): boolean {
  return !protectedBy && sunHeight > sunFrom;
}

/** a sandstorm comes every `period` seconds of game time and lasts `lasts` of them (data/hazards.ts) */
export function inStorm(time: number, period: number, lasts: number): boolean {
  return time % period < lasts;
}
