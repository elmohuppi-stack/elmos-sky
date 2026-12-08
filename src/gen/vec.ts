// Plain unit directions on the sphere, without three.js. Only exactly rounded operations (see noise.ts).

export interface Dir {
  x: number;
  y: number;
  z: number;
}

export function normalize(x: number, y: number, z: number): Dir {
  const l = Math.sqrt(x * x + y * y + z * z);
  return { x: x / l, y: y / l, z: z / l };
}

export const dot = (a: Dir, b: Dir): number => a.x * b.x + a.y * b.y + a.z * b.z;

/**
 * distance between two unit directions on a sphere of the given radius, measured along the chord.
 * Up to a few hundred metres on a planet of kilometres it equals the distance along the ground to a
 * millimetre, and it needs no Math.acos.
 */
export function chord(a: Dir, b: Dir, radius: number): number {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) * radius;
}
