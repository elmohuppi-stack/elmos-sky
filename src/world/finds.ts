// Finds: things in the world the scanner reacts to (phase 1b, the understanding test). A Cartographers'
// stele with three lines on its face, crystal veins that lean towards where they lead and glow and hum
// louder the closer they get, and the survey point where they meet. Placeholders from basic shapes like the
// props (OPEN_QUESTIONS, no. 6). Placement is data (src/data/finds/); here they get their shape.
import {
  AdditiveBlending, BoxGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Mesh,
  MeshBasicMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3,
} from 'three';
import type { FindData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { rng } from '../gen/noise';
import type { Dir } from '../gen/vec';
import type { Collider } from '../player/walker';
import { toon } from '../render/toon';
import type { ScanTarget } from '../systems/scanner';

const Y = new Vector3(0, 1, 0);

/** crystal clusters along a vein every VEIN_STEP metres, the last one VEIN_STOP metres before its goal */
export const VEIN_STEP = 9;
export const VEIN_STOP = 14;

const v3 = (d: Dir) => new Vector3(d.x, d.y, d.z).normalize();

/** directions along the great circle from one direction towards another, every step metres from skip metres on,
 * ending stop metres short */
export function veinDirs(from: Dir, to: Dir, radius: number, skip = 0, step = VEIN_STEP, stop = VEIN_STOP): Vector3[] {
  const a = v3(from), b = v3(to);
  const angle = Math.acos(Math.min(1, a.dot(b)));
  const axis = new Vector3().crossVectors(a, b).normalize();
  const length = angle * radius - stop;
  const out: Vector3[] = [];
  for (let s = skip; s <= length + 1e-6; s += step) out.push(a.clone().applyAxisAngle(axis, s / radius));
  return out;
}

/** the part of b across the plane of up, normalised: the way from a point with that up towards b */
function along(up: Vector3, b: Vector3): Vector3 {
  const t = b.clone().sub(up.clone().multiplyScalar(b.dot(up)));
  return t.lengthSq() < 1e-12 ? new Vector3(1, 0, 0).cross(up).normalize() : t.normalize();
}

/** a rotation with +Y up and +Z towards fwd (fwd lies across up) */
function facing(up: Vector3, fwd: Vector3): Quaternion {
  const x = new Vector3().crossVectors(up, fwd).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, up, fwd));
}

/** a hexagonal crystal 1 m tall with a point, its foot at the origin */
function crystalGeometry() {
  return new LatheGeometry([new Vector2(0, 0), new Vector2(0.24, 0.02), new Vector2(0.2, 0.68), new Vector2(0, 1)], 6);
}

/** glow at rest and after a pulse: a colour times a level */
const GLOW = new Color(0x8ff0ff);
const VEIN_GLOW = new Color(0.25, 0.75, 1);

interface Lit {
  /** glow at rest */
  rest: number;
  /** when the last flash started (s, find time) and how strong it is */
  at: number;
  gain: number;
}

const level = (l: Lit, t: number) => l.rest + (t >= l.at ? l.gain * Math.exp(-(t - l.at) * 1.8) : 0);

export class Finds {
  readonly group = new Group();
  readonly colliders: Collider[] = [];
  readonly targets: ScanTarget[] = [];
  /** the signal sources (Phase 6, systems/signal.ts): what the receiver can tune to, by find */
  readonly signals: { id: string; entry: string; freq: number; pos: Vector3; needs?: string }[] = [];
  /** hidden finds that a milestone shows (a puzzle solved), by the milestone */
  private gates: { id: string; needs: string }[] = [];
  /** finds the receiver has not locked yet: no target, and out of sight */
  private hidden = new Set<string>();
  private parts = new Map<string, Group>();
  /** where nothing else should grow or lie: per find a circle around it, and for veins the clusters */
  private keepOut: { centre: Vector3; r: number; points: Vector3[]; pr: number }[] = [];
  private time = 0;
  /** single finds (stele, survey point): one glow material each */
  private lamps = new Map<string, { mat: MeshBasicMaterial; lit: Lit }>();
  /** vein clusters: one glow each, and the instances of their shells */
  private clusters: { lit: Lit; first: number; count: number; find: string }[] = [];
  private shells: InstancedMesh | null = null;
  /** until when the shells have to be recoloured every frame */
  private busyUntil = -1;

  constructor(private p: PlanetData, private ground: Ground, finds: FindData[], sites: SiteData[]) {
    const mine = finds.filter((f) => f.body === p.id);
    const start = sites.find((s) => s.body === p.id && s.kind === 'start');
    const veins: { f: FindData; goal: FindData }[] = [];
    for (const f of mine) if (f.hidden) this.hidden.add(f.id);
    for (const f of mine) if (f.hidden && f.needs && f.freq === undefined) this.gates.push({ id: f.id, needs: f.needs });
    for (const f of mine) {
      if (f.shape === 'stele') this.stele(f, start ? v3(start.dir) : null);
      else if (f.shape === 'wreck') this.wreck(f);
      else if (f.shape === 'marker') this.marker(f);
      else if (f.shape === 'arch') this.arch(f);
      else if (f.shape === 'reef') this.reef(f);
      else {
        const goal = mine.find((g) => g.id === f.toward);
        if (goal) veins.push({ f, goal });
      }
    }
    if (veins.length) this.veins(veins);
    this.group.traverse((o) => {
      if (o instanceof Mesh && !o.userData.noShadow) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }

  /** the targets the scanner and the codex see: hidden finds are none of them until the receiver locks */
  visibleTargets(): ScanTarget[] {
    return this.targets.filter((t) => !this.hidden.has(t.find));
  }

  /** the hidden finds (not signals) that the milestone shows */
  gatedBy(milestone: string): string[] {
    return this.gates.filter((g) => g.needs === milestone).map((g) => g.id);
  }

  /** not yet locked by the receiver */
  isHidden(id: string): boolean {
    return this.hidden.has(id);
  }

  /** the receiver has locked a hidden find: it stands out, and it is a target from now on */
  reveal(id: string) {
    if (!this.hidden.delete(id)) return;
    const g = this.parts.get(id);
    if (g) g.visible = true;
  }

  /** a wreck with a signal, buried in the sand until the receiver finds it (Phase 6, the first echo) */
  private wreck(f: FindData) {
    const up = v3(f.dir), pos = this.at(up);
    const g = new Group();
    const hull = toon({ color: 0x9aa0a8 });
    const glow = this.lamp(f.id, 0.5);
    const plate = new BoxGeometry(3.4, 0.3, 1.6);
    const a = new Mesh(plate, hull);
    a.position.set(0, 0.5, 0);
    a.rotation.set(0.2, 0.4, 0.35);
    g.add(a);
    const b = new Mesh(plate, hull);
    b.position.set(2.4, 0.3, 1.2);
    b.rotation.set(-0.1, -0.6, -0.5);
    g.add(b);
    // the board that hums on its frequency: a small glowing shard in the middle
    const shard = new Mesh(new IcosahedronGeometry(0.5, 0), glow);
    shard.position.set(-0.8, 0.9, 0.6);
    g.add(shard);
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(Y, up);
    g.visible = !this.hidden.has(f.id);
    this.group.add(g);
    this.parts.set(f.id, g);
    this.colliders.push({ center: pos.clone().addScaledVector(up, 0.5), radius: 1.6 });
    this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: pos.clone().addScaledVector(up, 0.8), radius: 2.0, voice: 1, index: 0 });
    this.keepOut.push({ centre: pos, r: 6, points: [], pr: 0 });
    if (f.freq !== undefined) this.signals.push({ id: f.id, entry: f.entry, freq: f.freq, pos: pos.clone().addScaledVector(up, 0.8), needs: f.needs });
  }

  /** ground point at a direction */
  private at(dir: Vector3) {
    return dir.clone().multiplyScalar(this.p.radius + this.ground.height(dir));
  }

  private lamp(id: string, rest: number) {
    const mat = new MeshBasicMaterial({ color: GLOW.clone().multiplyScalar(rest) });
    this.lamps.set(id, { mat, lit: { rest, at: -1e9, gain: 0 } });
    return mat;
  }

  /** a block of dark stone; on its face three glowing lines meet in a small ring */
  private stele(f: FindData, faceTo: Vector3 | null) {
    const up = v3(f.dir), pos = this.at(up);
    const g = new Group();
    const stone = toon({ color: 0x4f5570 });
    const glow = this.lamp(f.id, 0.75);
    const slab = new Mesh(new BoxGeometry(1.3, 7.5, 0.7), stone);
    slab.position.y = 3.4;
    g.add(slab);
    const foot = new Mesh(new CylinderGeometry(1.4, 1.8, 0.6, 7), stone);
    foot.position.y = 0.1;
    g.add(foot);
    // the symbol on the face (+Z): three lines from below that meet at the top, like the veins at the survey point
    const meet = new Vector3(0, 6.1, 0.36);
    for (const [x, y] of [[-0.45, 3.6], [0.06, 3.0], [0.5, 4.1]]) {
      const from = new Vector3(x, y, 0.36), d = meet.clone().sub(from);
      const line = new Mesh(new BoxGeometry(0.07, d.length(), 0.03), glow);
      line.position.copy(from).addScaledVector(d, 0.5);
      line.rotation.z = Math.atan2(-d.x, d.y);
      g.add(line);
    }
    const ring = new Mesh(new TorusGeometry(0.17, 0.04, 6, 18), glow);
    ring.position.copy(meet);
    g.add(ring);
    // a thin band round the top, as before
    const band = new Mesh(new BoxGeometry(1.34, 0.1, 0.74), glow);
    band.position.y = 6.9;
    g.add(band);
    g.position.copy(pos);
    // the face turned towards the crash site, where one comes from; leaning a little, it is old
    g.quaternion.copy(facing(up, faceTo ? along(up, faceTo) : along(up, new Vector3(0, 1, 0))));
    g.rotateX(0.04);
    g.rotateZ(0.03);
    this.group.add(g);
    this.colliders.push({ center: pos.clone().addScaledVector(up, 1.2), radius: 1.0 });
    this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: pos.clone().addScaledVector(up, 2.4), radius: 1.1, voice: 1, index: 0 });
    this.keepOut.push({ centre: pos, r: 5, points: [], pr: 0 });
  }

  /** a sphere of the stele's stone, half in the ground, in a circle of plates */
  private marker(f: FindData) {
    const up = v3(f.dir), pos = this.at(up);
    const g = new Group();
    const stone = toon({ color: 0x4f5570 });
    const glow = this.lamp(f.id, 0.6);
    const ball = new Mesh(new SphereGeometry(1.6, 28, 16), stone);
    ball.position.y = 0.35;
    g.add(ball);
    // grooves cut into it: rows of measures, glowing faintly
    for (const [y, tilt] of [[0.95, 0], [0.35, 0], [0.6, 0.9], [0.6, -0.9]]) {
      const r = tilt ? 1.62 : Math.sqrt(1.6 * 1.6 - (y - 0.35) ** 2) + 0.02;
      const groove = new Mesh(new TorusGeometry(r, 0.035, 6, 40), glow);
      groove.position.y = tilt ? 0.35 : y;
      groove.rotation.x = Math.PI / 2;
      if (tilt) groove.rotation.y = tilt;
      g.add(groove);
    }
    const cap = new Mesh(new SphereGeometry(0.16, 10, 8), glow);
    cap.position.y = 1.97;
    g.add(cap);
    const plate = new BoxGeometry(1.5, 0.22, 0.9);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const m = new Mesh(plate, stone);
      m.position.set(Math.cos(a) * 4.4, 0.02, Math.sin(a) * 4.4);
      m.rotation.y = -a + Math.PI / 2;
      m.rotation.z = 0.05 * ((i % 3) - 1);
      g.add(m);
    }
    g.position.copy(pos);
    g.quaternion.setFromUnitVectors(Y, up);
    this.group.add(g);
    this.colliders.push({ center: pos.clone().addScaledVector(up, 0.35), radius: 1.7 });
    this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: pos.clone().addScaledVector(up, 0.9), radius: 1.6, voice: 1, index: 0 });
    this.keepOut.push({ centre: pos, r: 8, points: [], pr: 0 });
  }

  /**
   * a natural arch of stone in the shallow sea (Phase 5b): two pillars and a span, and a small crystal on the crown
   * that glows when the pulse passes. Its feet stand on the ground; one can walk through the gap.
   */
  private arch(f: FindData) {
    const up = v3(f.dir), pos = this.at(up);
    const g = new Group();
    const stone = toon({ color: 0x5c6078 });
    const crown = this.lamp(f.id, 0.2);
    const span = new Mesh(new TorusGeometry(2.2, 0.7, 8, 20, Math.PI), stone);
    span.position.y = 1.6;
    g.add(span);
    const pillars = [-2.2, 2.2];
    for (const x of pillars) {
      const pillar = new Mesh(new BoxGeometry(1.2, 2.4, 1.4), stone);
      pillar.position.set(x, 0.6, 0);
      g.add(pillar);
    }
    const gem = new Mesh(new SphereGeometry(0.2, 10, 8), crown);
    gem.position.set(0, 4.6, 0);
    g.add(gem);
    g.position.copy(pos);
    g.quaternion.copy(facing(up, along(up, new Vector3(0, 1, 0))));
    this.group.add(g);
    for (const x of pillars) {
      const centre = new Vector3(x, 1.0, 0).applyQuaternion(g.quaternion).add(pos);
      this.colliders.push({ center: centre, radius: 0.9 });
    }
    this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: pos.clone().addScaledVector(up, 4.6), radius: 1.4, voice: 1, index: 0 });
    this.keepOut.push({ centre: pos, r: 8, points: [], pr: 0 });
  }

  /** a reef in the shallows (Phase 5b): a patch of stone and coral lumps, one of them with a faint glow */
  private reef(f: FindData) {
    const up = v3(f.dir), pos = this.at(up);
    const g = new Group();
    const coral = toon({ color: 0xa8674f }), pale = toon({ color: 0xc98f6e });
    const glow = this.lamp(f.id, 0.15);
    const lump = new IcosahedronGeometry(1, 0);
    const r = rng(f.id.length * 7919 + 17);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + r() * 0.4, d = 1 + r() * 2.6;
      const m = new Mesh(lump, i % 3 ? coral : pale);
      m.scale.set(0.5 + r() * 0.7, 0.35 + r() * 0.5, 0.5 + r() * 0.6);
      m.position.set(Math.cos(a) * d, 0.3 * m.scale.y, Math.sin(a) * d);
      m.rotation.set(r(), r() * 3, r() * 0.5);
      g.add(m);
    }
    const crystal = new Mesh(new SphereGeometry(0.22, 10, 8), glow);
    crystal.position.set(0, 0.7, 0);
    g.add(crystal);
    g.position.copy(pos);
    g.quaternion.copy(facing(up, along(up, new Vector3(0, 1, 0))));
    this.group.add(g);
    this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: pos.clone().addScaledVector(up, 0.8), radius: 2.2, voice: 1, index: 0 });
    this.keepOut.push({ centre: pos, r: 6, points: [], pr: 0 });
  }

  /** all veins in two instanced meshes: the crystals and an additive shell around each that glows */
  private veins(list: { f: FindData; goal: FindData }[]) {
    const sea = this.p.seaLevel;
    type Crystal = { m: Matrix4; shell: Matrix4 };
    const crystals: Crystal[] = [];
    // instance matrices are float32: relative to the first vein's goal, never to the planet centre
    const origin = this.at(v3(list[0].goal.dir));
    const q = new Quaternion(), lean = new Quaternion(), spin = new Quaternion(), s = new Vector3(), pos = new Vector3();
    for (const { f, goal } of list) {
      const dirs = veinDirs(f.dir, goal.dir, this.p.radius, f.skip ?? 0);
      const goalUp = v3(goal.dir);
      const r = rng(this.p.seed + f.id.length * 131 + Math.round(f.dir.x * 1e5));
      const points: Vector3[] = [];
      dirs.forEach((up, i) => {
        const h = this.ground.height(up);
        if (sea !== null && h < sea + 0.3) return;
        const ground = up.clone().multiplyScalar(this.p.radius + h);
        // 0 at the start of the vein, 1 at its end: louder, brighter and bigger towards the goal
        const k = dirs.length > 1 ? i / (dirs.length - 1) : 1;
        const toGoal = along(up, goalUp);
        const axis = new Vector3().crossVectors(up, toGoal).normalize();
        const first = crystals.length;
        const n = 3 + Math.floor(r() * 3);
        for (let c = 0; c < n; c++) {
          const side = (r() - 0.5) * 1.6, ahead = (r() - 0.5) * 1.4;
          const sideDir = new Vector3().crossVectors(toGoal, up);
          pos.copy(ground).addScaledVector(sideDir, side).addScaledVector(toGoal, ahead);
          // sit it on the ground where it stands, a little sunk in
          const d = pos.clone().normalize();
          const size = (0.55 + r() * 0.9) * (0.8 + 0.5 * k);
          pos.copy(d).multiplyScalar(this.p.radius + this.ground.height(d) - size * 0.15);
          spin.setFromAxisAngle(Y, r() * Math.PI * 2);
          q.setFromUnitVectors(Y, up).multiply(spin);
          // every tip leans towards the goal
          lean.setFromAxisAngle(axis, 0.45 + (r() - 0.5) * 0.25);
          q.premultiply(lean);
          s.set(size * (0.8 + r() * 0.4), size, size * (0.8 + r() * 0.4));
          const local = pos.clone().sub(origin);
          const m = new Matrix4().compose(local, q, s);
          const shell = new Matrix4().compose(local.clone().addScaledVector(up, -0.05 * size), q, s.clone().multiply(new Vector3(1.45, 1.18, 1.45)));
          crystals.push({ m, shell });
        }
        this.clusters.push({ lit: { rest: 0.12 + 0.4 * k, at: -1e9, gain: 0 }, first, count: n, find: f.id });
        this.targets.push({ find: f.id, entry: f.entry, body: this.p.id, shape: f.shape, pos: ground.clone().addScaledVector(up, 0.5), radius: 1.0, voice: k, index: this.clusters.length - 1 });
        points.push(ground);
      });
      if (points.length) {
        const centre = points[0].clone().add(points[points.length - 1]).multiplyScalar(0.5);
        const reach = points[0].distanceTo(points[points.length - 1]) / 2 + VEIN_STEP;
        // half the step between clusters: the whole line stays clear, not only the clusters
        this.keepOut.push({ centre, r: reach, points, pr: VEIN_STEP / 2 + 0.5 });
      }
    }
    if (!crystals.length) return;
    const geo = crystalGeometry();
    const core = new InstancedMesh(geo, toon({ color: 0x5fb8e8 }), crystals.length);
    const shells = new InstancedMesh(geo, new MeshBasicMaterial({ transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false }), crystals.length);
    shells.userData.noShadow = true;
    crystals.forEach((c, i) => {
      core.setMatrixAt(i, c.m);
      shells.setMatrixAt(i, c.shell);
    });
    for (const mesh of [core, shells]) {
      mesh.position.copy(origin);
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
    this.shells = shells;
    this.recolour();
  }

  /** whether a direction lies on or right beside a find, where no tree or rock should stand */
  blocks(d: Dir): boolean {
    const p = new Vector3(d.x, d.y, d.z).normalize().multiplyScalar(this.p.radius);
    for (const k of this.keepOut) {
      // heights are left out: compared on a sphere of the planet's radius, a few metres too much does no harm
      const c = k.centre.clone().normalize().multiplyScalar(this.p.radius);
      if (p.distanceTo(c) > k.r) continue;
      if (!k.points.length) return true;
      for (const q of k.points) if (p.distanceTo(q.clone().normalize().multiplyScalar(this.p.radius)) < k.pr) return true;
    }
    return false;
  }

  /** a find lights up: the pulse passed it (delay: seconds from now) */
  flash(t: ScanTarget, delay = 0, gain = 1.3) {
    const lit = t.shape === 'vein' ? this.clusters[t.index]?.lit : this.lamps.get(t.find)?.lit;
    if (!lit) return;
    lit.at = this.time + delay;
    lit.gain = gain;
    this.busyUntil = Math.max(this.busyUntil, lit.at + 3);
  }

  /** a conclusion drawn: every vein lights up in a wave that runs to where it leads, then the stele and the survey point */
  celebrate() {
    for (const t of this.targets) {
      if (t.shape === 'vein') this.flash(t, t.voice * 1.8, 1.6);
      else this.flash(t, 2, 2);
    }
  }

  /** every frame */
  update(dt: number) {
    this.time += dt;
    for (const { mat, lit } of this.lamps.values()) mat.color.copy(GLOW).multiplyScalar(level(lit, this.time));
    if (this.time <= this.busyUntil) this.recolour();
  }

  private recolour() {
    const shells = this.shells;
    if (!shells) return;
    const c = new Color();
    for (const cl of this.clusters) {
      c.copy(VEIN_GLOW).multiplyScalar(level(cl.lit, this.time));
      for (let i = cl.first; i < cl.first + cl.count; i++) shells.setColorAt(i, c);
    }
    if (shells.instanceColor) shells.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    for (const { mat } of this.lamps.values()) mat.dispose();
  }
}
