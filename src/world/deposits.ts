// Deposits (GDD, section 6): where the three resources lie in the ground. A mineral lump, a bio pod or a crystal
// cluster, placed by data (src/data/deposits/) in the flat ground round the start site. With the tool in hand the
// player aims at one (a beam from the tool reaches it, up to DEPOSIT.reach) and holds B: the beam cuts for a few
// seconds and yields a unit; then it is empty for a while and shrinks, and grows back. Only the look and the mining
// live here: what is carried is in the inventory (src/systems/inventory.ts), main.ts moves the one into the other.
import { BufferAttribute, BufferGeometry, Group, IcosahedronGeometry, Line, LineBasicMaterial, LatheGeometry, Mesh, MeshBasicMaterial, SphereGeometry, TetrahedronGeometry, Vector2, Vector3 } from 'three';
import type { DepositData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { toon } from '../render/toon';
import { resource, type ResourceId } from '../data/resources';
import { frameOf, spotAt } from './place';

const Y = new Vector3(0, 1, 0);

export const DEPOSIT = {
  /** how far the beam reaches from the eye (m), and how far off the middle of the view it may be (rad) */
  reach: 30,
  cone: (4 * Math.PI) / 180,
  /** how long B is held on the beam to mine one unit (s) */
  mineTime: 2,
  /** how long a deposit is empty after mining (s) */
  regrow: 30,
  /** scale of an empty deposit */
  emptyScale: 0.55,
};

/** how many units one mining gives: minerals and bio samples two, the rare energy crystal one (Plan 5.8, softened early) */
export const DEPOSIT_YIELD: Record<ResourceId, number> = { mineral: 2, bio: 2, kristall: 1 };

export interface Deposit {
  data: DepositData;
  /** where it lies (planet frame) */
  pos: Vector3;
  /** seconds until it can be mined again; 0 when it is ready */
  wait: number;
  group: Group;
  /** an insight it waits for (data after) is not drawn yet: it is hidden and cannot be mined (Plan 5.11) */
  locked: boolean;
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

/** the splinters that fly off a deposit while it is mined (Plan: mining animation, 0.1.53) */
interface Chip {
  mesh: Mesh;
  vel: Vector3;
  life: number;
  from: Vector3;
}
const CHIP_LIFE = 0.7;
const CHIP_MAX = 60;
const CHIP_GEO = new TetrahedronGeometry(0.07, 0);

export class Deposits {
  readonly group = new Group();
  readonly list: Deposit[] = [];
  /** the splinters, in their own group; the pool is reused */
  private readonly fx = new Group();
  private chips: Chip[] = [];
  private chipsFree: Mesh[] = [];
  private spawnTimer = 0;
  /** seconds since the start, for the pulse of the beam and the shake of the deposit */
  private t = 0;
  /** a burst of splinters is due (the deposit was mined out) */
  private burst = false;
  /** the beam from the tool to the deposit being mined: drawn while B is held on a ready deposit */
  private beamLine: Line | null = null;
  private readonly beamPos = new Float32Array(6);
  /** the mining in progress, 0..1, and the deposit it is on */
  progress = 0;
  private working: Deposit | null = null;
  /** told when a deposit is mined out, so the empty ones can be saved */
  onMined: ((d: Deposit) => void) | null = null;

  /**
   * deposits of this body. Metres east and north of its start site are turned into directions in the ground
   * plane there, so a deposit keeps its place for every planet size.
   */
  constructor(p: PlanetData, ground: Ground, data: DepositData[], sites: SiteData[]) {
    this.group.add(this.fx);
    const frame = frameOf(p, sites);
    if (!frame) return;
    for (const d of data) {
      if (d.body !== p.id) continue;
      const { dir, pos } = spotAt(p, ground, frame, d.east, d.north);
      const g = new Group();
      g.add(BUILD[d.resource](resource(d.resource).color));
      g.position.copy(pos).addScaledVector(dir, -0.05);
      g.quaternion.setFromUnitVectors(Y, dir);
      g.traverse((o) => {
        if (o instanceof Mesh) o.castShadow = true;
      });
      this.group.add(g);
      g.visible = !d.after;
      this.list.push({ data: d, pos, wait: 0, group: g, locked: !!d.after });
    }
  }

  /**
   * shows and unlocks the deposits whose insight is drawn (data after, Plan 5.11): known is the list of insight ids
   * the codex has drawn. A locked deposit is hidden and cannot be aimed at.
   */
  gate(known: readonly string[]) {
    for (const d of this.list) {
      if (!d.data.after) continue;
      const open = known.includes(d.data.after);
      d.locked = !open;
      d.group.visible = open;
    }
  }

  /** the deposit the beam points at: within reach of the eye, and nearest to the middle of the view */
  aim(eye: Vector3, fwd: Vector3): Deposit | null {
    let best: Deposit | null = null, bestAngle = DEPOSIT.cone;
    const to = new Vector3();
    for (const d of this.list) {
      if (d.locked || d.pos.distanceTo(eye) > DEPOSIT.reach) continue;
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

  /** the beam from the tool (from) to the deposit (to); null hides it */
  beam(from: Vector3 | null, to: Vector3 | null) {
    if (!from || !to) {
      if (this.beamLine) this.beamLine.visible = false;
      return;
    }
    if (!this.beamLine) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(this.beamPos, 3));
      this.beamLine = new Line(geo, new LineBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.85 }));
      this.beamLine.renderOrder = 2;
      this.beamLine.frustumCulled = false;
      this.group.add(this.beamLine);
    }
    this.beamPos.set([from.x, from.y, from.z, to.x, to.y, to.z]);
    (this.beamLine.geometry.attributes.position as BufferAttribute).needsUpdate = true;
    this.beamLine.visible = true;
    // the beam pulses while it cuts, faster the nearer the deposit is to giving way
    const m = this.beamLine.material as LineBasicMaterial;
    m.opacity = 0.55 + 0.4 * Math.abs(Math.sin(this.t * (8 + 14 * this.progress)));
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
    this.burst = true;
    this.onMined?.(target);
    return target.data.resource;
  }

  /**
   * the empty deposits with the epoch time they are ready again (saved, src/save/store.ts). Wall-clock time, so a
   * deposit keeps regrowing while the game is closed.
   */
  readyTimes(now: number): Record<string, number> {
    const out: Record<string, number> = {};
    for (const d of this.list) if (d.wait > 0) out[d.data.id] = now + d.wait * 1000;
    return out;
  }

  /** takes the saved empty deposits: each waits until its time, if that is still ahead */
  restoreReady(ready: Record<string, number>, now: number) {
    for (const d of this.list) {
      const at = ready[d.data.id];
      if (typeof at === 'number' && at > now) d.wait = (at - now) / 1000;
    }
  }

  /** every frame: empty deposits count down and show as shrunk */
  update(dt: number) {
    this.t += dt;
    for (const d of this.list) {
      if (d.wait > 0) d.wait = Math.max(0, d.wait - dt);
      // the deposit being cut shakes a little more the nearer it is to giving way; an empty one shrinks
      const cutting = this.working === d ? this.progress : 0;
      const s = d.wait > 0 ? DEPOSIT.emptyScale : 1 + 0.05 * cutting * Math.sin(this.t * 60);
      if (d.group.scale.x !== s) d.group.scale.setScalar(s);
    }
    this.splinters(dt);
  }

  /** splinters fly off the deposit being cut, and a burst when it gives way; they fall and shrink away */
  private splinters(dt: number) {
    const w = this.working;
    if (w && this.progress > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 0.06;
        this.spawn(w, 2);
      }
    }
    if (this.burst) {
      this.burst = false;
      for (const d of this.list) if (d.wait === DEPOSIT.regrow) this.spawn(d, 16);
    }
    const keep: Chip[] = [];
    for (const c of this.chips) {
      c.life -= dt;
      if (c.life <= 0) {
        c.mesh.visible = false;
        this.chipsFree.push(c.mesh);
        continue;
      }
      const up = c.from.clone().normalize();
      c.vel.addScaledVector(up, -6 * dt);
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.scale.setScalar(Math.max(0.05, c.life / CHIP_LIFE));
      c.mesh.rotation.x += 9 * dt;
      keep.push(c);
    }
    this.chips = keep;
  }

  /** n splinters leave a deposit: they fly out roughly away from the ground */
  private spawn(d: Deposit, n: number) {
    const up = d.pos.clone().normalize();
    for (let i = 0; i < n && this.chips.length < CHIP_MAX; i++) {
      const mesh = this.chipsFree.pop() ?? this.newChip();
      mesh.visible = true;
      (mesh.material as MeshBasicMaterial).color.setHex(resource(d.data.resource).color);
      mesh.position.copy(d.pos).addScaledVector(up, 0.3);
      const side = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      const vel = up.clone().multiplyScalar(2.5 + 2 * Math.random()).addScaledVector(side, 2);
      this.chips.push({ mesh, vel, life: CHIP_LIFE * (0.6 + 0.4 * Math.random()), from: d.pos.clone() });
    }
  }

  private newChip(): Mesh {
    const m = new Mesh(CHIP_GEO, new MeshBasicMaterial());
    this.fx.add(m);
    return m;
  }

  dispose() {
    for (const c of this.chips) (c.mesh.material as MeshBasicMaterial).dispose();
    for (const m of this.chipsFree) (m.material as MeshBasicMaterial).dispose();
    this.beamLine?.geometry.dispose();
    (this.beamLine?.material as LineBasicMaterial | undefined)?.dispose();
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      }
    });
    this.group.removeFromParent();
  }
}
