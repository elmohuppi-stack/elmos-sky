// The bubble plants on Mira's sea floor (data/bubbles.ts, Plan 4.8): a small cone on the ground, and bubbles that rise
// from its top in a slow loop. Their places come from the ground: the deepest place the search finds near the start,
// and the line from the shallows to it. No DOM, no Three.js outside this file.
import { ConeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, InstancedMesh, SphereGeometry, Vector3 } from 'three';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { MIRA_BUBBLES } from '../data/bubbles';
import { frameOf, spotAt } from './place';

/** the places on the line from the start to the deepest place, under the surface: east, north metres */
export function trailPoints(depthAt: (east: number, north: number) => number, plants: number): { east: number; north: number }[] {
  let best = { east: 0, north: 0, depth: 0 };
  const cfg = MIRA_BUBBLES;
  for (let b = 0; b < cfg.bearings; b++) {
    const a = (b / cfg.bearings) * Math.PI * 2;
    for (let s = 1; s <= cfg.steps; s++) {
      const d = (cfg.radius * s) / cfg.steps;
      const east = Math.sin(a) * d, north = Math.cos(a) * d;
      const depth = depthAt(east, north);
      if (depth > best.depth) best = { east, north, depth };
    }
  }
  if (best.depth < cfg.deep) return [];
  const out: { east: number; north: number }[] = [];
  for (let i = 1; i <= plants; i++) {
    const f = i / plants;
    const east = best.east * f, north = best.north * f;
    if (depthAt(east, north) >= cfg.deep) out.push({ east, north });
  }
  return out;
}

export class LuftBlasen {
  readonly group = new Group();
  private bubbles: InstancedMesh | null = null;
  private tops: Vector3[] = [];
  private dirs: Vector3[] = [];
  private t0 = performance.now() / 1000;
  private m = new Matrix4();
  private pos = new Vector3();

  constructor(p: PlanetData, ground: Ground, sites: SiteData[]) {
    const frame = frameOf(p, sites);
    if (!frame || p.seaLevel === null) return;
    const sea = p.seaLevel;
    const depthAt = (east: number, north: number) => sea - ground.height(spotAt(p, ground, frame, east, north).dir);
    const points = trailPoints(depthAt, MIRA_BUBBLES.plants);
    if (!points.length) return;
    const stalk = new MeshBasicMaterial({ color: 0x3f8f6a });
    const cone = new ConeGeometry(0.6, 2.2, 6);
    const ball = new SphereGeometry(0.22, 6, 4);
    const glow = new MeshBasicMaterial({ color: 0xd8f4ff, transparent: true, opacity: 0.7 });
    const n = points.length * MIRA_BUBBLES.bubbles;
    this.bubbles = new InstancedMesh(ball, glow, n);
    for (const pt of points) {
      const spot = spotAt(p, ground, frame, pt.east, pt.north);
      const up = spot.dir.clone();
      const plant = new Mesh(cone, stalk);
      plant.position.copy(spot.pos).addScaledVector(up, 1.1);
      plant.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up);
      this.group.add(plant);
      this.tops.push(spot.pos.clone().addScaledVector(up, 2.4));
      this.dirs.push(up);
    }
    this.group.add(this.bubbles);
    this.update();
  }

  /** every frame: the bubbles rise from each plant's top and start again below it */
  update() {
    if (!this.bubbles) return;
    const t = performance.now() / 1000 - this.t0;
    let k = 0;
    for (let i = 0; i < this.tops.length; i++) {
      for (let j = 0; j < MIRA_BUBBLES.bubbles; j++) {
        const phase = (t / 4 + j / MIRA_BUBBLES.bubbles + i * 0.37) % 1;
        this.pos.copy(this.tops[i]).addScaledVector(this.dirs[i], phase * MIRA_BUBBLES.rise);
        this.m.makeTranslation(this.pos.x, this.pos.y, this.pos.z);
        this.bubbles.setMatrixAt(k++, this.m);
      }
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
}
