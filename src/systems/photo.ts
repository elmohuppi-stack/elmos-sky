// The photo (GDD, section 4): a picture of a known find completes its entry. Its rating says how good the photo
// is: from a fitting distance (4 to 25 m) and with the find near the middle of the picture. A good photo
// (rating 2) also shows the extra text of the entry. Pure functions here; main.ts takes the picture.
import type { Vector3 } from 'three';
import type { ScanTarget } from './scanner';

/** how far a find may be from the camera, m, to make a fitting picture */
export const PHOTO = { near: 4, far: 25, reach: 60, cone: (20 * Math.PI) / 180, centred: (6 * Math.PI) / 180 };

/** the rating 0..2 of a photo: one point for the distance, one for the middle of the picture */
export function rate(dist: number, angle: number): number {
  return (dist >= PHOTO.near && dist <= PHOTO.far ? 1 : 0) + (angle <= PHOTO.centred ? 1 : 0);
}

/** the find in view that is nearest the middle of the picture: a known one within reach, or null */
export function inView(
  targets: readonly ScanTarget[], known: (entry: string) => boolean, eye: Vector3, fwd: Vector3,
): { target: ScanTarget; dist: number; angle: number } | null {
  let best: { target: ScanTarget; dist: number; angle: number } | null = null;
  for (const t of targets) {
    if (!known(t.entry)) continue;
    const to = t.pos.clone().sub(eye);
    const dist = to.length() - t.radius;
    if (dist > PHOTO.reach || dist < 0) continue;
    const angle = Math.acos(Math.min(1, Math.max(-1, to.normalize().dot(fwd))));
    if (angle > PHOTO.cone) continue;
    if (!best || angle < best.angle) best = { target: t, dist, angle };
  }
  return best;
}
