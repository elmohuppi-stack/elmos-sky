// The path on Mira (data/weg.ts, Plan 3.5): flat pale stones on the ground, shown only when the gate stands and the
// sun is low over that stone. The stones have no collision: they show the way. No DOM, no Three.js outside this file.
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Dir } from '../gen/vec';

export interface Stone {
  mesh: Mesh;
  up: Dir;
}

/** the unit directions between two unit directions, evenly spaced, both ends included */
export function along(from: Dir, to: Dir, n: number): Dir[] {
  const out: Dir[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1);
    const x = from.x + (to.x - from.x) * t, y = from.y + (to.y - from.y) * t, z = from.z + (to.z - from.z) * t;
    const l = Math.hypot(x, y, z);
    out.push({ x: x / l, y: y / l, z: z / l });
  }
  return out;
}

/** whether the sun stands in the window over a stone: low over the horizon, morning or evening */
export function sunLow(up: Dir, sun: Dir, window: readonly [number, number]): boolean {
  const h = up.x * sun.x + up.y * sun.y + up.z * sun.z;
  return h >= window[0] && h <= window[1];
}

export class Weg {
  readonly group = new Group();
  readonly stones: Stone[] = [];

  constructor(ground: (d: Dir) => number, radius: number, dirs: Dir[]) {
    const geo = new CylinderGeometry(1.4, 1.6, 0.3, 10);
    const mat = new MeshBasicMaterial({ color: 0xe9e2cf });
    const Y = new Vector3(0, 1, 0), up = new Vector3();
    for (const d of dirs) {
      const mesh = new Mesh(geo, mat);
      up.set(d.x, d.y, d.z);
      mesh.position.copy(up).multiplyScalar(radius + ground(d));
      mesh.quaternion.setFromUnitVectors(Y, up);
      mesh.visible = false;
      this.group.add(mesh);
      this.stones.push({ mesh, up: d });
    }
  }

  /** the stones the sun lights stand, while the gate stands; returns whether any is shown */
  update(sun: Dir, gated: boolean, window: readonly [number, number]): boolean {
    let any = false;
    for (const s of this.stones) {
      s.mesh.visible = gated && sunLow(s.up, sun, window);
      any ||= s.mesh.visible;
    }
    return any;
  }
}
