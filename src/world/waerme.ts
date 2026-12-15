// The warm vents of Glas (data/waerme.ts, Plan 4.4 and 4.6): glowing flat rings on the ground at each vent. They
// show once the codex has drawn the gate, and keep the walker warm within reach. No DOM, no Three.js outside this file.
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { frameOf, spotAt } from './place';

export class Waerme {
  readonly group = new Group();
  private pos: Vector3[] = [];
  private rings: Mesh[] = [];

  constructor(p: PlanetData, ground: Ground, sites: SiteData[], vents: readonly { east: number; north: number }[], private reach: number) {
    const frame = frameOf(p, sites);
    if (!frame) return;
    const geo = new CylinderGeometry(2.2, 2.6, 0.2, 14);
    const mat = new MeshBasicMaterial({ color: 0xff9a5a, transparent: true, opacity: 0.8 });
    for (const v of vents) {
      const spot = spotAt(p, ground, frame, v.east, v.north);
      const ring = new Mesh(geo, mat);
      ring.position.copy(spot.pos);
      ring.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), spot.dir);
      ring.visible = false;
      this.group.add(ring);
      this.rings.push(ring);
      this.pos.push(spot.pos.clone());
    }
  }

  /** shows the vents (or hides them) */
  setShown(on: boolean) {
    for (const r of this.rings) r.visible = on;
  }

  /** whether a vent is within reach of the point (the walker's place in the planet's frame) */
  near(point: Vector3): boolean {
    return this.pos.some((v) => v.distanceTo(point) <= this.reach);
  }
}
