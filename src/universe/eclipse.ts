// The eclipse of the sun by Pip, seen from Mira (Plan 4.1): the share of the sun's disc that Pip covers. Both discs
// are angles seen from Mira: Pip's radius over its distance, the sun's radius over its distance. Pip is smaller than
// the sun from Mira, so it never covers all of it: the darkest share is about two thirds. No Three.js here.

/** the angle between two directions (any length), radians */
export function angleBetween(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
  const la = Math.hypot(a.x, a.y, a.z), lb = Math.hypot(b.x, b.y, b.z);
  const c = (a.x * b.x + a.y * b.y + a.z * b.z) / (la * lb);
  return Math.acos(Math.min(1, Math.max(-1, c)));
}

/**
 * the share of disc b (angular radius rb) covered by disc a (angular radius ra), 0 to 1, at the angle d between them
 * (the area of two overlapping circles, divided by the area of b)
 */
export function overlapShare(d: number, ra: number, rb: number): number {
  if (d >= ra + rb) return 0;
  if (d <= Math.abs(ra - rb)) return Math.min(ra, rb) ** 2 / rb ** 2;
  const r1 = ra * ra, r2 = rb * rb;
  const a1 = Math.acos((d * d + r1 - r2) / (2 * d * ra));
  const a2 = Math.acos((d * d + r2 - r1) / (2 * d * rb));
  const area = r1 * a1 + r2 * a2 - 0.5 * Math.sqrt((-d + ra + rb) * (d + ra - rb) * (d - ra + rb) * (d + ra + rb));
  return area / (Math.PI * r2);
}

/** the share of the sun covered by Pip, seen from Mira: positions in Mira's frame, radii in metres */
export function eclipseShare(pip: { x: number; y: number; z: number }, sun: { x: number; y: number; z: number }, pipRadius: number, sunRadius: number): number {
  const ra = pipRadius / Math.hypot(pip.x, pip.y, pip.z);
  const rb = sunRadius / Math.hypot(sun.x, sun.y, sun.z);
  return overlapShare(angleBetween(pip, sun), ra, rb);
}
