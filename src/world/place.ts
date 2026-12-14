// Places in the world by metres, not by angles: east and north of a point on the sphere, in the plane of its
// ground. Used for everything the content puts near the start site (deposits, reactive plants, the cave), so a
// place keeps its position for every planet size (src/data/ holds the metres).
import { Vector3 } from 'three';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';

const Y = new Vector3(0, 1, 0);

export interface Spot {
  /** unit direction from the planet's centre */
  dir: Vector3;
  /** the ground there, planet frame (radius plus height) */
  pos: Vector3;
}

/**
 * the start site's direction and its east and north axes on the sphere. Mira has a start site; the other bodies have
 * spawn places only, and their content is placed from the first one (Tiefland, data/sites/planets.ts).
 */
export function frameOf(p: PlanetData, sites: SiteData[]) {
  const start = sites.find((s) => s.body === p.id && s.kind === 'start') ?? sites.find((s) => s.body === p.id && s.kind === 'spawn');
  if (!start) return null;
  const up = new Vector3(start.dir.x, start.dir.y, start.dir.z).normalize();
  const ref = Math.abs(up.y) > 0.9 ? new Vector3(1, 0, 0) : Y;
  const east = new Vector3().crossVectors(ref, up).normalize();
  const north = new Vector3().crossVectors(up, east).normalize();
  return { up, east, north };
}

/** the spot east and north metres of the frame's point, on the ground */
export function spotAt(p: PlanetData, ground: Ground, frame: ReturnType<typeof frameOf>, east: number, north: number): Spot {
  const f = frame!;
  const dir = f.up.clone().multiplyScalar(p.radius).addScaledVector(f.east, east).addScaledVector(f.north, north).normalize();
  const h = ground.height({ x: dir.x, y: dir.y, z: dir.z });
  return { dir, pos: dir.clone().multiplyScalar(p.radius + h) };
}
