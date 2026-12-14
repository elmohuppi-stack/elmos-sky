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

/** the walker is in the zone when the sun stands high enough over the ground there, nothing protects them and they are not in the shade */
export function heatExposed(sunHeight: number, sunFrom: number, protectedBy: boolean, shaded: boolean): boolean {
  return !protectedBy && !shaded && sunHeight > sunFrom;
}

/** a sandstorm comes every `period` seconds of game time and lasts `lasts` of them (data/hazards.ts) */
export function inStorm(time: number, period: number, lasts: number): boolean {
  return time % period < lasts;
}

/**
 * the walker stands in the shade when the ground between them and the sun is higher than the ray to it. The ray is
 * marched outwards from the feet in `steps` steps up to `reach` metres; `height` is the ground's height over the
 * planet's base radius in a unit direction (the walker's `height`). Presentation-free and no DOM.
 */
export function inShade(
  feet: { x: number; y: number; z: number },
  sun: { x: number; y: number; z: number },
  radius: number,
  height: (d: { x: number; y: number; z: number }) => number,
  reach = 300,
  steps = 24,
): boolean {
  const len = Math.hypot(feet.x, feet.y, feet.z);
  const sLen = Math.hypot(sun.x, sun.y, sun.z);
  const d = { x: sun.x / sLen, y: sun.y / sLen, z: sun.z / sLen };
  for (let k = 1; k <= steps; k++) {
    const t = (reach * k) / steps;
    const q = { x: feet.x / len * radius + d.x * t, y: feet.y / len * radius + d.y * t, z: feet.z / len * radius + d.z * t };
    const r = Math.hypot(q.x, q.y, q.z);
    const dir = { x: q.x / r, y: q.y / r, z: q.z / r };
    if (r < radius + height(dir)) return true;
  }
  return false;
}
