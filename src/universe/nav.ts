// Navigation between the bodies of the home system: what can be aimed at (T, the map), how far it is, how
// fast one closes on it, and how the space near a far planet moves. Everything in the frame the game computes
// in now (TECHNICAL_ARCHITECTURE, 2.2). Presentation and flight aids, not the height function.
import { Vector3 } from 'three';

export interface NavTarget {
  id: string;
  name: string;
  /** what it is, for the map and the labels */
  kind: 'planet' | 'moon';
  radius: number;
  /** centre and motion in the frame now */
  pos: Vector3;
  vel: Vector3;
  /** where the pulse drive stops, m from the centre */
  stop: number;
  /** a body with ground one can land on (Mira, Pip); the far planets are only discs so far */
  landable: boolean;
}

const d = new Vector3(), rv = new Vector3();

/** metres to the surface (negative: under it) */
export function surfaceDistance(t: NavTarget, from: Vector3): number {
  return t.pos.distanceTo(from) - t.radius;
}

/** how fast one closes on it, m/s (negative: moving away) */
export function closingSpeed(t: NavTarget, from: Vector3, vel: Vector3): number {
  d.subVectors(t.pos, from);
  const len = d.length();
  if (len < 1e-6) return 0;
  return rv.subVectors(vel, t.vel).dot(d) / len;
}

/** seconds until there at the speed now, or null when not closing on it */
export function eta(t: NavTarget, from: Vector3, vel: Vector3): number | null {
  const v = closingSpeed(t, from, vel);
  const left = surfaceDistance(t, from);
  if (v < 1 || left <= 0) return null;
  return left / v;
}

/** the target nearest to the view direction, within maxAngle (rad), or null; skip: not this one */
export function aimedTarget(targets: NavTarget[], from: Vector3, view: Vector3, maxAngle: number, skip?: (t: NavTarget) => boolean): NavTarget | null {
  let best: NavTarget | null = null, bestA = Infinity;
  for (const t of targets) {
    if (skip?.(t)) continue;
    d.subVectors(t.pos, from);
    const len = d.length();
    if (len < 1e-6) continue;
    // a big body close by counts from its rim, not just its centre
    const a = Math.max(0, Math.acos(Math.min(1, Math.max(-1, d.dot(view) / len))) - Math.asin(Math.min(1, t.radius / len)));
    if (a < maxAngle && a < bestA) {
      bestA = a;
      best = t;
    }
  }
  return best;
}

/** the next one after `current`, nearest first; null after the last (no target); skip: not these (the body one is at) */
export function nextTarget(targets: NavTarget[], from: Vector3, current: string | null, skip?: (t: NavTarget) => boolean): NavTarget | null {
  const order = targets.filter((t) => !skip?.(t)).sort((a, b) => surfaceDistance(a, from) - surfaceDistance(b, from));
  if (!order.length) return null;
  const i = order.findIndex((t) => t.id === current);
  return i < 0 ? order[0] : (order[i + 1] ?? null);
}

/** near a far planet the space moves with it: full within `full` radii of its centre, none beyond `none` radii.
 * Returns the drift (into out) or null when no planet is near */
export function driftAt(targets: NavTarget[], from: Vector3, out: Vector3, full = 8, none = 16): Vector3 | null {
  for (const t of targets) {
    if (t.landable || t.vel.lengthSq() < 1e-6) continue;
    const r = t.pos.distanceTo(from) / t.radius;
    if (r >= none) continue;
    const w = r <= full ? 1 : 1 - (r - full) / (none - full);
    return out.copy(t.vel).multiplyScalar(w);
  }
  return null;
}

/** metres, from 10 km on in km */
export function fmtDistance(m: number): string {
  if (m < 1000) return `${Math.max(0, m).toFixed(0)} m`;
  if (m < 10000) return `${(m / 1000).toFixed(2).replace('.', ',')} km`;
  return `${Math.round(m / 1000).toLocaleString('de-DE')} km`;
}

/** seconds as "12 s", "3 min 20 s", "1 h 05 min" */
export function fmtDuration(s: number): string {
  if (s < 60) return `${Math.ceil(s)} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')} min`;
}
