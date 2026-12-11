// Plants and rocks scattered per cell around the player. A cell is a square of the cube under the sphere,
// 64 × 64 cells per face (about 150 m on Mira). Each cell scatters its things from its own seed, so a place
// always looks the same. Cells near the player are kept, far ones dropped. Everything of one kind is drawn
// as one InstancedMesh whose matrices are relative to an anchor near the player (float32 stays exact).
// Taken forward from phase 3 on 7 December 2026, because open land without plants read as boring.
import {
  Color, ConeGeometry, CylinderGeometry, DodecahedronGeometry, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, Quaternion, SphereGeometry, Vector3, type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { fbm, rng, simplex3, smooth } from '../gen/noise';
import { chord, type Dir } from '../gen/vec';
import type { Collider } from '../player/walker';
import { beachWidth, dryness, lushness, moisture } from '../render/biome';
import { toon } from '../render/toon';

const FACES: [number[], number[], number[]][] = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];
const CELLS = 64;
/** candidates tried per cell */
const TRIES = 170;

enum Kind { Tree, Bush, Grass, Rock }

interface KindSpec {
  /** drawn up to this distance from the player, metres */
  reach: number;
  capacity: number;
  /** collision radius per unit of scale (0: none), and the height of its centre per unit of scale */
  collide: number;
  collideY: number;
}

const KINDS: Record<Kind, KindSpec> = {
  [Kind.Tree]: { reach: 650, capacity: 6000, collide: 0.3, collideY: 1 },
  [Kind.Bush]: { reach: 350, capacity: 5000, collide: 0, collideY: 0 },
  [Kind.Grass]: { reach: 110, capacity: 9000, collide: 0, collideY: 0 },
  [Kind.Rock]: { reach: 450, capacity: 3000, collide: 0.8, collideY: 0.3 },
};

interface Thing {
  kind: Kind;
  /** ground point, planet frame */
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  /** brightness variation */
  tint: number;
  /** how dry the place is (biome.ts): grass and leaves turn yellow-olive */
  dry: number;
}

function cellOf(d: Dir): { face: number; i: number; j: number } {
  const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
  const face = ax >= ay && ax >= az ? (d.x > 0 ? 0 : 1) : ay >= az ? (d.y > 0 ? 2 : 3) : d.z > 0 ? 4 : 5;
  const [n, u, v] = FACES[face];
  const dn = d.x * n[0] + d.y * n[1] + d.z * n[2];
  const a = (d.x * u[0] + d.y * u[1] + d.z * u[2]) / dn, b = (d.x * v[0] + d.y * v[1] + d.z * v[2]) / dn;
  const clampI = (t: number) => Math.min(CELLS - 1, Math.max(0, Math.floor(((t + 1) / 2) * CELLS)));
  return { face, i: clampI(a), j: clampI(b) };
}

/** paints a geometry in one colour (linear), for merging parts of different colours */
function paint(g: BufferGeometry, hex: number): BufferGeometry {
  const c = new Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new Float32BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

/** Mira's own plants: umbrella trees with flat crowns, round bushes, tufts of blades */
function shapes(): Record<Kind, BufferGeometry> {
  const trunk = paint(new CylinderGeometry(0.12, 0.22, 4.4, 5, 1, true).translate(0, 2.2, 0), 0x7a5a3c);
  const crown = paint(new SphereGeometry(2.3, 8, 5).scale(1, 0.38, 1).translate(0, 4.6, 0), 0x3f8f5a);
  const crown2 = paint(new SphereGeometry(1.4, 7, 4).scale(1, 0.4, 1).translate(0.5, 5.3, -0.3), 0x56a865);
  const tree = mergeGeometries([trunk, crown, crown2])!;
  const bush = mergeGeometries([
    paint(new SphereGeometry(0.75, 7, 5).translate(0, 0.45, 0), 0x4c9150),
    paint(new SphereGeometry(0.55, 7, 5).translate(0.6, 0.35, 0.2), 0x5aa25a),
    paint(new SphereGeometry(0.5, 7, 5).translate(-0.45, 0.3, -0.35), 0x447f47),
  ])!;
  const blades: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    blades.push(paint(new ConeGeometry(0.05, 0.7 + (i % 3) * 0.2, 3).translate(0, 0.35, 0).rotateZ(0.25 * Math.cos(a)).rotateX(0.25 * Math.sin(a)).translate(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12), i % 2 ? 0x9fd36a : 0x86c25a));
  }
  const grass = mergeGeometries(blades)!;
  const rock = paint(new DodecahedronGeometry(1, 0), 0x9a9184);
  return { [Kind.Tree]: tree, [Kind.Bush]: bush, [Kind.Grass]: grass, [Kind.Rock]: rock };
}

export class Scatter {
  readonly group = new Group();
  colliders: Collider[] = [];
  private meshes: InstancedMesh[] = [];
  private cells = new Map<string, Thing[]>();
  private wanted: string[] = [];
  private lastCheck = new Vector3(1e9, 0, 0);
  private anchor = new Vector3(1e9, 0, 0);
  private dirty = false;
  private forest;
  private moist;
  private beach;
  private avoid: { dir: Dir; r: number }[];

  /** blocked: where nothing may grow (the finds) */
  constructor(private p: PlanetData, private ground: Ground, sites: SiteData[], private blocked: (d: Dir) => boolean = () => false) {
    this.forest = simplex3(p.seed + 201);
    this.moist = moisture(p);
    this.beach = beachWidth(p);
    this.avoid = sites.filter((s) => s.body === p.id).map((s) => ({ dir: s.dir, r: s.flatRadius + s.blend * 0.6 }));
    const geo = shapes();
    for (const kind of [Kind.Tree, Kind.Bush, Kind.Grass, Kind.Rock]) {
      const m = new InstancedMesh(geo[kind], toon({ vertexColors: true }), KINDS[kind].capacity);
      m.count = 0;
      m.frustumCulled = false; // instances spread around the anchor; the bounding sphere would be stale
      m.castShadow = kind !== Kind.Grass;
      m.receiveShadow = true;
      this.meshes[kind] = m;
      this.group.add(m);
    }
  }

  /** call every frame with the eye position (planet frame); generates new cells for at most budgetMs */
  update(eye: Vector3, budgetMs = 3): boolean {
    if (eye.distanceToSquared(this.lastCheck) > 20 * 20) {
      this.lastCheck.copy(eye);
      this.wanted = this.cellsAround(eye);
      const keep = new Set(this.wanted);
      for (const key of [...this.cells.keys()]) {
        if (!keep.has(key)) {
          this.cells.delete(key);
          this.dirty = true;
        }
      }
    }
    const t0 = performance.now();
    for (const key of this.wanted) {
      if (this.cells.has(key)) continue;
      this.cells.set(key, this.generate(key));
      this.dirty = true;
      if (performance.now() - t0 > budgetMs) break;
    }
    if (this.dirty || eye.distanceToSquared(this.anchor) > 40 * 40) {
      this.rebuild(eye);
      return true;
    }
    return false;
  }

  /** everything around eye at once, for the start */
  prebuild(eye: Vector3) {
    this.lastCheck.set(1e9, 0, 0);
    this.update(eye, Infinity);
  }

  dispose() {
    for (const m of this.meshes) {
      m.geometry.dispose();
      m.dispose();
    }
  }

  /** keys of the cells within reach of the farthest kind, nearest first */
  private cellsAround(eye: Vector3): string[] {
    const up = eye.clone().normalize();
    const e = new Vector3(0, 1, 0).cross(up);
    if (e.lengthSq() < 1e-8) e.set(1, 0, 0);
    e.normalize();
    const n = up.clone().cross(e);
    const reach = KINDS[Kind.Tree].reach, stepM = 50, R = this.p.radius;
    const seen = new Map<string, number>();
    const d = new Vector3();
    for (let y = -reach; y <= reach; y += stepM) {
      for (let x = -reach; x <= reach; x += stepM) {
        const dist = Math.hypot(x, y);
        if (dist > reach + stepM) continue;
        d.copy(up).addScaledVector(e, x / R).addScaledVector(n, y / R).normalize();
        const c = cellOf(d), key = `${c.face}/${c.i}/${c.j}`;
        if (!seen.has(key) || seen.get(key)! > dist) seen.set(key, dist);
      }
    }
    return [...seen.entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k);
  }

  private generate(key: string): Thing[] {
    const [face, i, j] = key.split('/').map(Number);
    const [n, u, v] = FACES[face];
    const p = this.p, R = p.radius, sea = p.seaLevel ?? -Infinity, k = R / p.refRadius;
    const r = rng((Math.imul(face + 1, 0x9e3779b1) ^ Math.imul(i + 7, 0x85ebca6b) ^ Math.imul(j + 13, 0xc2b2ae35) ^ p.seed) >>> 0);
    const size = 2 / CELLS, a0 = -1 + i * size, b0 = -1 + j * size;
    const out: Thing[] = [];
    const dirAt = (a: number, b: number): Dir => {
      const x = n[0] + u[0] * a + v[0] * b, y = n[1] + u[1] * a + v[1] * b, z = n[2] + u[2] * a + v[2] * b;
      const l = Math.sqrt(x * x + y * y + z * z);
      return { x: x / l, y: y / l, z: z / l };
    };
    const da = 1.5 / R;
    for (let t = 0; t < TRIES; t++) {
      const a = a0 + r() * size, b = b0 + r() * size;
      const roll = r(), yaw = r() * Math.PI * 2, sr = r(), tint = r();
      const d = dirAt(a, b);
      const h = this.ground.height(d);
      if (h < sea + 0.8 || (p.seaLevel !== null && h - sea < this.beach(d))) continue;
      if (this.avoid.some((s) => chord(d, s.dir, R) < s.r) || this.blocked(d)) continue;
      const da2 = dirAt(a + da, b), db2 = dirAt(a, b + da);
      const sx = (this.ground.height(da2) - h) / (chord(d, da2, R) || 1), sy = (this.ground.height(db2) - h) / (chord(d, db2, R) || 1);
      const slope = Math.sqrt(sx * sx + sy * sy);
      const f = fbm(this.forest, d.x, d.y, d.z, 3, 4);
      const hs = h - sea;
      // the biome (biome.ts): dense forest where it is wet, a few umbrella trees, yellow grass and more
      // stones in the dry savanna, groves on the meadows between
      const m = this.moist(d, hs), lush = lushness(m), dry = dryness(m);
      let kind: Kind | null = null, scale = 1;
      if (slope > 0.75) {
        if (roll < 0.35) { kind = Kind.Rock; scale = 0.6 + sr * sr * 2.6; }
      } else {
        const grove = smooth(-0.05, 0.4, f);
        const treeP = ((0.03 + 0.14 * grove) * (1 - 0.75 * dry) + 0.3 * lush * smooth(-0.4, 0.2, f)) * (1 - smooth(260 * k, 340 * k, hs)) * (1 - smooth(0.4, 0.6, slope));
        const bushP = (0.05 + 0.1 * lush + smooth(-0.2, 0.3, f) * 0.08) * (1 - 0.5 * dry);
        const grassP = 0.45 * (1 - smooth(0.3, 0.55, slope));
        const rockP = 0.03 + 0.05 * dry;
        if (roll < treeP) { kind = Kind.Tree; scale = 0.7 + sr * 0.7; }
        else if (roll < treeP + bushP) { kind = Kind.Bush; scale = 0.6 + sr * 0.9; }
        else if (roll < treeP + bushP + grassP) { kind = Kind.Grass; scale = 0.7 + sr * 0.8; }
        else if (roll < treeP + bushP + grassP + rockP) { kind = Kind.Rock; scale = 0.3 + sr * sr * 1.4; }
      }
      if (kind === null) continue;
      const rr = R + h - (kind === Kind.Rock ? scale * 0.3 : 0.05);
      out.push({ kind, x: d.x * rr, y: d.y * rr, z: d.z * rr, yaw, scale, tint, dry });
    }
    return out;
  }

  private rebuild(eye: Vector3) {
    this.dirty = false;
    const up = eye.clone().normalize();
    this.anchor.copy(up).multiplyScalar(this.p.radius + this.ground.height(up));
    this.group.position.copy(this.anchor);
    const counts = [0, 0, 0, 0];
    const m = new Matrix4(), q = new Quaternion(), qy = new Quaternion(), s = new Vector3(), pos = new Vector3(), dir = new Vector3();
    const col = new Color(), Y = new Vector3(0, 1, 0);
    this.colliders = [];
    for (const things of this.cells.values()) {
      for (const t of things) {
        pos.set(t.x, t.y, t.z);
        const dist = pos.distanceTo(eye), spec = KINDS[t.kind];
        if (dist > spec.reach || counts[t.kind] >= spec.capacity) continue;
        dir.copy(pos).normalize();
        q.setFromUnitVectors(Y, dir).multiply(qy.setFromAxisAngle(Y, t.yaw));
        if (t.kind === Kind.Rock) s.set(t.scale * (0.8 + t.tint * 0.5), t.scale * (0.5 + t.tint * 0.3), t.scale);
        else s.setScalar(t.scale);
        m.compose(pos.clone().sub(this.anchor), q, s);
        const mesh = this.meshes[t.kind], idx = counts[t.kind]++;
        mesh.setMatrixAt(idx, m);
        // brightness, and in the dry the green turns yellow-olive (grass fully, bushes and crowns a little)
        const b = 0.82 + t.tint * 0.3, dy = t.dry * (t.kind === Kind.Grass ? 1 : t.kind === Kind.Rock ? 0 : 0.45);
        mesh.setColorAt(idx, col.setRGB(b * (1 + 0.9 * dy), b * (1 + 0.05 * dy), b * (1 - 0.45 * dy)));
        if (spec.collide && dist < 120) {
          this.colliders.push({ center: pos.clone().addScaledVector(dir, spec.collideY * t.scale), radius: spec.collide * t.scale });
        }
      }
    }
    // upload only the part in use: the buffers hold room for 23 000 things (1.5 MB), and sending all of it
    // each time took up to 30 ms in one frame
    this.meshes.forEach((mesh, kind) => {
      mesh.count = counts[kind];
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        if (!attr) continue;
        attr.clearUpdateRanges();
        if (!counts[kind]) continue;
        attr.addUpdateRange(0, counts[kind] * attr.itemSize);
        attr.needsUpdate = true;
      }
    });
  }
}
