// Deposits (GDD, section 6): where the three resources lie in the ground. A mineral lump, a bio pod or a crystal
// cluster, placed by data (src/data/deposits/) in the flat ground round the start site. Holding B at one for a
// moment mines a unit; then it is empty for a while and shrinks, and grows back. Only the look and the mining
// live here: what is carried is in the inventory (src/systems/inventory.ts), main.ts moves the one into the other.
import { Group, IcosahedronGeometry, LatheGeometry, Mesh, SphereGeometry, Vector2, Vector3 } from 'three';
import type { DepositData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { toon } from '../render/toon';
import { resource, type ResourceId } from '../data/resources';

const Y = new Vector3(0, 1, 0);

export const DEPOSIT = {
  /** how close the feet must be (m), and how far off the middle of the view it may be (rad) */
  reach: 3.5,
  cone: (35 * Math.PI) / 180,
  /** how long B is held to mine one unit (s) */
  mineTime: 1.5,
  /** how long a deposit is empty after mining (s) */
  regrow: 60,
  /** scale of an empty deposit */
  emptyScale: 0.55,
};

export interface Deposit {
  data: DepositData;
  /** where it lies (planet frame) */
  pos: Vector3;
  /** seconds until it can be mined again; 0 when it is ready */
  wait: number;
  group: Group;
}

// a lump of stone: a few faceted pieces
function mineralGroup(color: number): Group {
  const g = new Group();
  const stone = toon({ color });
  const geo = new IcosahedronGeometry(0.42, 0);
  for (const [x, y, z, s] of [[0, 0.3, 0, 1], [0.5, 0.18, 0.2, 0.7], [-0.4, 0.14, -0.3, 0.55]] as const) {
    const m = new Mesh(geo, stone);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.rotation.set(x * 2, z * 3, y);
    g.add(m);
  }
  return g;
}

// a pod of living stuff: two soft green bulbs on the ground
function bioGroup(color: number): Group {
  const g = new Group();
  const pod = toon({ color });
  const lit = toon({ color: 0xb8f08a });
  const body = new Mesh(new SphereGeometry(0.4, 16, 10), pod);
  body.scale.set(1, 0.8, 1);
  body.position.y = 0.32;
  g.add(body);
  const bud = new Mesh(new SphereGeometry(0.18, 10, 8), lit);
  bud.position.set(0.28, 0.2, 0.12);
  g.add(bud);
  return g;
}

// three hexagonal crystals leaning together, like the veins' (finds.ts)
function kristallGroup(color: number): Group {
  const g = new Group();
  const mat = toon({ color });
  const geo = new LatheGeometry([new Vector2(0, 0), new Vector2(0.2, 0.02), new Vector2(0.17, 0.6), new Vector2(0, 0.95)], 6);
  for (const [x, z, lean, h] of [[0, 0, 0, 1], [0.22, -0.1, 0.25, 0.75], [-0.2, 0.12, -0.3, 0.6]] as const) {
    const m = new Mesh(geo, mat);
    m.position.set(x, 0, z);
    m.scale.set(1, h, 1);
    m.rotation.set(lean * 0.6, 0, lean);
    g.add(m);
  }
  return g;
}

const BUILD: Record<ResourceId, (c: number) => Group> = {
  mineral: mineralGroup,
  bio: bioGroup,
  kristall: kristallGroup,
};

export class Deposits {
  readonly group = new Group();
  readonly list: Deposit[] = [];
  /** the mining in progress, 0..1, and the deposit it is on */
  progress = 0;
  private working: Deposit | null = null;

  /**
   * deposits of this body. Metres east and north of its start site are turned into directions in the ground
   * plane there, so a deposit keeps its place for every planet size.
   */
  constructor(p: PlanetData, ground: Ground, data: DepositData[], sites: SiteData[]) {
    const start = sites.find((s) => s.body === p.id && s.kind === 'start');
    if (!start) return;
    const up = new Vector3(start.dir.x, start.dir.y, start.dir.z).normalize();
    const ref = Math.abs(up.y) > 0.9 ? new Vector3(1, 0, 0) : Y;
    const east = new Vector3().crossVectors(ref, up).normalize();
    const north = new Vector3().crossVectors(up, east).normalize();
    for (const d of data) {
      if (d.body !== p.id) continue;
      const dir = up.clone().multiplyScalar(p.radius).addScaledVector(east, d.east).addScaledVector(north, d.north).normalize();
      const h = ground.height({ x: dir.x, y: dir.y, z: dir.z });
      const pos = dir.clone().multiplyScalar(p.radius + h);
      const g = new Group();
      g.add(BUILD[d.resource](resource(d.resource).color));
      g.position.copy(pos).addScaledVector(dir, -0.05);
      g.quaternion.setFromUnitVectors(Y, dir);
      g.traverse((o) => {
        if (o instanceof Mesh) o.castShadow = true;
      });
      this.group.add(g);
      this.list.push({ data: d, pos, wait: 0, group: g });
    }
  }

  /** the deposit aimed at from the feet: within reach, and nearest to the middle of the view from the eye */
  aim(feet: Vector3, eye: Vector3, fwd: Vector3): Deposit | null {
    let best: Deposit | null = null, bestAngle = DEPOSIT.cone;
    const to = new Vector3();
    for (const d of this.list) {
      if (d.pos.distanceTo(feet) > DEPOSIT.reach) continue;
      to.subVectors(d.pos, eye);
      const len = to.length();
      const angle = len < 0.01 ? 0 : Math.acos(Math.min(1, Math.max(-1, to.dot(fwd) / len)));
      if (angle < bestAngle) {
        bestAngle = angle;
        best = d;
      }
    }
    return best;
  }

  /**
   * every frame while B may mine: target is the deposit aimed at (or null), holding whether B is held. Holding
   * long enough on a ready deposit mines it: returns the resource, once. Letting go or looking away starts again.
   */
  work(target: Deposit | null, holding: boolean, dt: number): ResourceId | null {
    if (!target || !holding || target.wait > 0) {
      this.working = null;
      this.progress = 0;
      return null;
    }
    if (this.working !== target) {
      this.working = target;
      this.progress = 0;
    }
    this.progress = Math.min(1, this.progress + dt / DEPOSIT.mineTime);
    if (this.progress < 1) return null;
    this.progress = 0;
    this.working = null;
    target.wait = DEPOSIT.regrow;
    return target.data.resource;
  }

  /** every frame: empty deposits count down and show as shrunk */
  update(dt: number) {
    for (const d of this.list) {
      if (d.wait > 0) d.wait = Math.max(0, d.wait - dt);
      const s = d.wait > 0 ? DEPOSIT.emptyScale : 1;
      if (d.group.scale.x !== s) d.group.scale.setScalar(s);
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      }
    });
    this.group.removeFromParent();
  }
}
