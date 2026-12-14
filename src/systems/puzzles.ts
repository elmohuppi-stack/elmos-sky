// The logic of the two puzzles of Phase 6 (data/puzzles.ts): a sight that faces a body, and a shadow that falls on a
// sign at one time of the day. Pure: no DOM, no Three.js; vectors are plain {x, y, z}. The sun and the walker come
// from main.ts.
import { frameOf } from './modules';
import { type Dir } from '../gen/vec';

const dot = (a: Dir, b: Dir) => a.x * b.x + a.y * b.y + a.z * b.z;
const sub = (a: Dir, b: Dir): Dir => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const len = (a: Dir) => Math.hypot(a.x, a.y, a.z);
const unit = (a: Dir): Dir => {
  const l = len(a) || 1;
  return { x: a.x / l, y: a.y / l, z: a.z / l };
};

/**
 * the sight faces the target: the view (fwd) points at it within `cone` (cosine), and the target stands above the
 * horizon of the walker (up dotted with the direction to it is positive). `eye` and `target` are in the body's frame.
 */
export function aimedAt(eye: Dir, fwd: Dir, up: Dir, target: Dir, cone: number): boolean {
  const toTarget = unit(sub(target, eye));
  if (dot(up, toTarget) <= 0) return false;
  return dot(unit(fwd), toTarget) >= cone;
}

/**
 * a point on the ground is in the shadow of a standing stone: the ray from the point towards the sun passes through
 * the stone, a cylinder from `base` along `up`, `height` high and `radius` wide. Nothing is in shadow when the sun
 * is below the point's horizon. Marched in steps of `step` metres up to `reach`.
 */
export function shadowed(point: Dir, sun: Dir, base: Dir, up: Dir, height: number, radius: number, reach = 80, step = 0.25): boolean {
  const s = unit(sun);
  if (dot(unit(point), s) <= 0) return false;
  for (let t = step; t <= reach; t += step) {
    const q = { x: point.x + s.x * t, y: point.y + s.y * t, z: point.z + s.z * t };
    const rel = sub(q, base);
    const along = dot(rel, up);
    if (along < 0 || along > height) continue;
    const across = { x: rel.x - up.x * along, y: rel.y - up.y * along, z: rel.z - up.z * along };
    if (len(across) < radius) return true;
  }
  return false;
}

/** the point `metres` from the stone's foot along a bearing (rad) from its first tangent, on its ground */
export function signPlace(base: Dir, metres: number, bearing: number, radius: number): Dir {
  const { up, t1, t2 } = frameOf(base);
  const k = metres / radius;
  const tx = t1.x * Math.cos(bearing) + t2.x * Math.sin(bearing);
  const ty = t1.y * Math.cos(bearing) + t2.y * Math.sin(bearing);
  const tz = t1.z * Math.cos(bearing) + t2.z * Math.sin(bearing);
  return unit({ x: up.x + tx * k, y: up.y + ty * k, z: up.z + tz * k });
}
