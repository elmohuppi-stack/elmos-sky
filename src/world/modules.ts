// The functional modules on a body (Phase 6): a placeholder shape for each one, standing on the ground where it was
// placed (systems/modules.ts). Built from basic shapes like the props and the finds (OPEN_QUESTIONS, no. 6). Each
// one has a collider so the walker cannot walk through it. Rebuilt when the list changes (world.ts).
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, Matrix4, Mesh, OctahedronGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';
import { module as moduleData } from '../data/modules';
import type { PlanetData } from '../data/types';
import type { Ground } from '../gen/height';
import type { Dir } from '../gen/vec';
import type { Collider } from '../player/walker';
import { toon } from '../render/toon';
import type { PlacedModule } from '../systems/modules';

const v3 = (d: Dir) => new Vector3(d.x, d.y, d.z).normalize();

/** a rotation with +Y up and +Z towards fwd (fwd lies across up) */
function standing(up: Vector3): Quaternion {
  const fwd = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0).cross(up).normalize() : new Vector3(1, 0, 0).cross(up).normalize();
  const x = new Vector3().crossVectors(up, fwd).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, up, fwd));
}

export class ModuleView {
  readonly group = new Group();
  readonly colliders: Collider[] = [];
  private geometries: { dispose(): void }[] = [];
  private materials: { dispose(): void }[] = [];

  constructor(planet: PlanetData, ground: Ground, list: PlacedModule[]) {
    for (const m of list) {
      const dir = v3(m.dir);
      const h = ground.height(dir);
      const foot = dir.clone().multiplyScalar(planet.radius + h);
      const part = this.build(m.id);
      part.position.copy(foot);
      part.quaternion.copy(standing(dir));
      this.group.add(part);
      this.colliders.push({ center: foot.clone().addScaledVector(dir, m.id === 'habitat' ? 2 : 1), radius: m.id === 'habitat' ? 3.2 : 1.6 });
    }
  }

  /** a placeholder for one kind, its foot at the origin, up along +Y */
  private build(id: string): Group {
    const g = new Group();
    const color = moduleData(id)?.color ?? 0xffffff;
    const mat = toon({ color });
    const dark = toon({ color: 0x3a3a44 });
    this.materials.push(mat, dark);
    const add = (geo: { dispose(): void }, m: Mesh | null, at?: [number, number, number]) => {
      this.geometries.push(geo);
      if (!m) return;
      if (at) m.position.set(at[0], at[1], at[2]);
      g.add(m);
    };
    if (id === 'habitat') {
      // a dome with a door
      const dome = new SphereGeometry(3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      add(dome, new Mesh(dome, mat));
      const door = new BoxGeometry(1.1, 1.8, 0.3);
      add(door, new Mesh(door, dark), [0, 0.9, 3]);
    } else if (id === 'lager') {
      // two crates
      const crate = new BoxGeometry(2.2, 1.6, 1.8);
      add(crate, new Mesh(crate, mat), [-1.4, 0.8, 0]);
      add(crate, new Mesh(crate, mat), [1.2, 0.8, 0.3]);
    } else if (id === 'energie') {
      // a drum with a crystal on top
      const drum = new CylinderGeometry(1.6, 1.8, 2.2, 16);
      add(drum, new Mesh(drum, mat), [0, 1.1, 0]);
      const crystal = new OctahedronGeometry(0.9);
      const glow = toon({ color: 0x8ff0ff });
      this.materials.push(glow);
      add(crystal, new Mesh(crystal, glow), [0, 2.9, 0]);
    } else if (id === 'scanner') {
      // a mast with a dish that points up
      const foot = new CylinderGeometry(0.5, 0.7, 1, 12);
      add(foot, new Mesh(foot, dark), [0, 0.5, 0]);
      const mast = new CylinderGeometry(0.12, 0.12, 3.4, 8);
      add(mast, new Mesh(mast, mat), [0, 2.7, 0]);
      const dish = new SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
      add(dish, new Mesh(dish, mat), [0, 4.4, 0]);
    } else if (id === 'landeplattform') {
      // a flat round pad with four lights at its edge
      const pad = new CylinderGeometry(3, 3.2, 0.3, 24);
      add(pad, new Mesh(pad, mat), [0, 0.15, 0]);
      const lightMat = toon({ color: 0xffd166 });
      this.materials.push(lightMat);
      const lamp = new SphereGeometry(0.2, 8, 6);
      for (const [x, z] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]] as const) add(lamp, new Mesh(lamp, lightMat), [x, 0.4, z]);
    } else if (id === 'labor') {
      // a low hall with an antenna
      const hall = new BoxGeometry(4, 2.6, 3);
      add(hall, new Mesh(hall, mat), [0, 1.3, 0]);
      const mast = new ConeGeometry(0.25, 2.4, 6);
      add(mast, new Mesh(mast, dark), [1.4, 3.8, -0.8]);
    }
    return g;
  }

  dispose() {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.group.removeFromParent();
  }
}
