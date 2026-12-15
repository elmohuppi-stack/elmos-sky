// Plants and rocks scattered per cell around the player. A cell is a square of the cube under the sphere,
// 64 × 64 cells per face (about 150 m on Mira). Each cell scatters its things from its own seed, so a place
// always looks the same. Cells near the player are kept, far ones dropped. Everything of one kind is drawn
// as one InstancedMesh whose matrices are relative to an anchor near the player (float32 stays exact).
// Taken forward from phase 3 on 7 December 2026, because open land without plants read as boring.
import {
  CylinderGeometry, Color, DodecahedronGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, MeshToonMaterial, Quaternion, SphereGeometry, Vector3, type BufferGeometry,
} from 'three';
import type { Life, PlanetData, Scenery, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { fbm, rng, simplex3, smooth } from '../gen/noise';
import { chord, type Dir } from '../gen/vec';
import type { Collider } from '../player/walker';
import { beachWidth, dryness, lushness, moisture } from '../render/biome';
import { toon } from '../render/toon';
import { chosenShape, paint } from './plants';
import { formsOf } from './forms';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FACES: [number[], number[], number[]][] = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];
const CELLS = 64;
/** candidates tried per cell */
const TRIES = 170;

/** umbrella tree, forest tree, bush, grass, rock, palm, glow plant (plants.ts, series A); under the sea: seagrass
 * (Tang), a fan coral (Fan) and kelp (Kelp), Phase 5b */
enum Kind { Tree, Bush, Grass, Rock, Forest, Palm, Glow, Tang, Fan, Kelp }
const ALL_KINDS = [Kind.Tree, Kind.Bush, Kind.Grass, Kind.Rock, Kind.Forest, Kind.Palm, Kind.Glow, Kind.Tang, Kind.Fan, Kind.Kelp];
/** the sea floor under the surface, m: plants and stones grow down to SEA_DEEP, thinning out from half of it (Phase 5b) */
const SEA_DEEP = 20;
/** the kinds under the sea: they sway in the water (the vertex shader below) */
const SEA_KINDS: Kind[] = [Kind.Tang, Kind.Fan, Kind.Kelp];
/** the time for the sway of the sea plants, s (set every frame from main.ts) */
export const swayClock = { value: 0 };

/** 0 by day, 1 at night: the glow plants light up (set from main.ts with the sky's light) */
export const glowNight = { value: 0 };
/** the scan ring the glow plants answer to: the terrain's (Terrain.scan), set per body */
export interface ScanRing { center: { value: Vector3 }; radius: { value: number }; on: { value: number } }

interface KindSpec {
  /** drawn up to this distance from the player, metres */
  reach: number;
  capacity: number;
  /** collision radius per unit of scale (0: none), and the height of its centre per unit of scale */
  collide: number;
  collideY: number;
}

const KINDS: Record<Kind, KindSpec> = {
  [Kind.Tree]: { reach: 650, capacity: 5000, collide: 0.3, collideY: 1 },
  [Kind.Forest]: { reach: 650, capacity: 5000, collide: 0.3, collideY: 1 },
  [Kind.Palm]: { reach: 500, capacity: 1500, collide: 0.25, collideY: 1 },
  [Kind.Glow]: { reach: 220, capacity: 2000, collide: 0, collideY: 0 },
  [Kind.Bush]: { reach: 350, capacity: 5000, collide: 0, collideY: 0 },
  [Kind.Grass]: { reach: 110, capacity: 9000, collide: 0, collideY: 0 },
  [Kind.Rock]: { reach: 450, capacity: 3000, collide: 0.8, collideY: 0.3 },
  [Kind.Tang]: { reach: 160, capacity: 6000, collide: 0, collideY: 0 },
  [Kind.Fan]: { reach: 160, capacity: 3000, collide: 0, collideY: 0 },
  [Kind.Kelp]: { reach: 200, capacity: 3000, collide: 0, collideY: 0 },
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

/** Mira's plants, the drafts chosen in the plant mockup (plants.ts), and the rocks; a planet with a scenery
 * (Dorn, Esse, Glas) has its own bush, rock and glowing plant (forms.ts) in their place */
function shapes(rockColor: number, scenery?: Scenery): { body: Record<Kind, BufferGeometry>; glow: BufferGeometry } {
  const mira = chosenShape('leucht');
  const own = scenery ? formsOf(scenery, rockColor) : null;
  const glow = own?.glow ?? { body: mira.body, glow: mira.glow! };
  return {
    body: {
      [Kind.Tree]: chosenShape('schirm').body, [Kind.Forest]: chosenShape('wald').body, [Kind.Bush]: own?.bush ?? chosenShape('busch').body,
      [Kind.Grass]: chosenShape('gras').body, [Kind.Palm]: chosenShape('kueste').body, [Kind.Glow]: glow.body,
      [Kind.Rock]: own?.rock ?? paint(new DodecahedronGeometry(1, 0), rockColor),
      [Kind.Tang]: seagrass(),
      [Kind.Fan]: fanCoral(),
      [Kind.Kelp]: kelp(),
    },
    glow: glow.glow,
  };
}

/** seagrass (Phase 5b): a tuft of thin blades in sea greens, a metre or so high, leaning a little */
function seagrass(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const greens = [0x3f9a6b, 0x58b07f, 0x2f7f5f];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.3, r = 0.05 + (i % 3) * 0.08, h = 0.9 + ((i * 5) % 4) * 0.25, lean = i % 2 ? 0.15 : -0.12;
    parts.push(paint(new CylinderGeometry(0.02, 0.05, h, 4, 2, true).translate(0, h / 2, 0).rotateZ(lean).translate(Math.cos(a) * r, 0, Math.sin(a) * r), greens[i % 3]));
  }
  return mergeGeometries(parts)!;
}

/** a fan coral (Phase 5b): flat fronds in a fan on a short stem, in rose and violet, on the reefs */
function fanCoral(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const cols = [0xb8457a, 0xd0606f, 0x9b3d8f];
  for (let i = 0; i < 6; i++) {
    const yaw = -0.9 + i * 0.36, h = 0.8 + ((i * 3) % 4) * 0.15;
    // a frond: a thin, wide lens stood up and turned about the stem
    parts.push(paint(new SphereGeometry(0.5, 8, 6).scale(0.1, h, 0.55).translate(0, h * 0.5, 0).rotateY(yaw).translate(0, 0.1, 0), cols[i % 3]));
  }
  parts.push(paint(new CylinderGeometry(0.06, 0.1, 0.3, 5).translate(0, 0.15, 0), 0x6b4a3e));
  return mergeGeometries(parts)!;
}

/** kelp (Phase 5b): three tall stalks, each with long leaves along it, in brown and olive, up to about 3 m */
function kelp(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const brown = [0x7a6a2c, 0x8c7b35, 0x65592a];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1, r = 0.08 + i * 0.05, h = 2.4 + i * 0.5;
    const at: [number, number, number] = [Math.cos(a) * r, 0, Math.sin(a) * r];
    parts.push(paint(new CylinderGeometry(0.03, 0.05, h, 4, 3, true).translate(0, h / 2, 0).translate(...at), brown[i]));
    for (let k = 0; k < 3; k++) {
      const y = h * (0.3 + k * 0.22);
      parts.push(
        paint(new SphereGeometry(0.5, 8, 4).scale(0.7, 0.04, 0.2).translate(0.35, 0, 0).rotateY(a + k * 1.3).translate(at[0], y, at[2]), brown[(i + k) % 3]),
      );
    }
  }
  return mergeGeometries(parts)!;
}

/**
 * the sea plants sway with the current (Phase 5b): a vertex shader moves each instance at its top, the more the
 * higher it stands, each with its own phase from its place. Only the sea kinds get it.
 */
function swaying(m: MeshToonMaterial): MeshToonMaterial {
  const look = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    look(sh, r);
    sh.uniforms.uSwayTime = swayClock;
    sh.vertexShader = 'uniform float uSwayTime;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      {
        float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
        transformed.x += (sin(uSwayTime * 1.3 + ph) * 0.12 + sin(uSwayTime * 2.9 + ph * 1.7) * 0.04) * position.y;
        transformed.z += cos(uSwayTime * 1.1 + ph) * 0.08 * position.y;
      }`,
    );
  };
  m.customProgramCacheKey = () => 'look-sway';
  return m;
}

/** the glowing parts: unlit, pale by day, bright at night, and lit up where the scan ring has passed */
function glowMaterial(scan: ScanRing | null): MeshBasicMaterial {
  const m = new MeshBasicMaterial({ vertexColors: true });
  const ring = scan ?? { center: { value: new Vector3() }, radius: { value: 0 }, on: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uGlowNight: glowNight, uScanCenter: ring.center, uScanRadius: ring.radius, uScanOn: ring.on });
    sh.vertexShader = 'varying vec3 vGlowView;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvGlowView = mvPosition.xyz;');
    sh.fragmentShader = 'uniform float uGlowNight, uScanRadius, uScanOn;\nuniform vec3 uScanCenter;\nvarying vec3 vGlowView;\n' + sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float glowScan = step( length( vGlowView - uScanCenter ), uScanRadius ) * uScanOn;
outgoingLight *= mix( 0.8, 1.7, uGlowNight ) + 1.8 * glowScan;
#include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'glow-plant';
  return m;
}

export class Scatter {
  readonly group = new Group();
  colliders: Collider[] = [];
  private meshes: InstancedMesh[] = [];
  /** the glowing parts of the glow plants, with the same matrices as their bodies */
  private glowMesh: InstancedMesh;
  private cells = new Map<string, Thing[]>();
  private wanted: string[] = [];
  private lastCheck = new Vector3(1e9, 0, 0);
  private anchor = new Vector3(1e9, 0, 0);
  private dirty = false;
  private forest;
  private moist;
  private beach;
  private avoid: { dir: Dir; r: number }[];
  /** how much of each kind grows here (PlanetData.life), Mira's density as 1 */
  private life: Required<Life>;

  /** blocked: where nothing may grow (the finds) */
  constructor(private p: PlanetData, private ground: Ground, sites: SiteData[], private blocked: (d: Dir) => boolean = () => false, scan: ScanRing | null = null, private trail: Dir | null = null) {
    this.forest = simplex3(p.seed + 201);
    this.moist = moisture(p);
    this.beach = beachWidth(p);
    this.avoid = sites.filter((s) => s.body === p.id).map((s) => ({ dir: s.dir, r: s.flatRadius + s.blend * 0.6 }));
    this.life = { trees: 1, forest: 1, bushes: 1, grass: 1, rocks: 1, glow: 1, palms: 1, scree: 0.35, rockColor: 0x9a9184, ...p.life };
    const geo = shapes(this.life.rockColor, p.scenery);
    for (const kind of ALL_KINDS) {
      const sea = SEA_KINDS.includes(kind);
      const material = sea ? swaying(toon({ vertexColors: true })) : toon({ vertexColors: true });
      const m = new InstancedMesh(geo.body[kind], material, KINDS[kind].capacity);
      m.count = 0;
      m.frustumCulled = false; // instances spread around the anchor; the bounding sphere would be stale
      // no sun under the sea: its plants cast no shadow, and the swaying ones would not match their shadow
      m.castShadow = kind !== Kind.Grass && kind !== Kind.Glow && !sea;
      m.receiveShadow = true;
      this.meshes[kind] = m;
      this.group.add(m);
    }
    this.glowMesh = new InstancedMesh(geo.glow, glowMaterial(scan), KINDS[Kind.Glow].capacity);
    this.glowMesh.count = 0;
    this.glowMesh.frustumCulled = false;
    this.group.add(this.glowMesh);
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
    for (const m of [...this.meshes, this.glowMesh]) {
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
    const p = this.p, R = p.radius, sea = p.seaLevel ?? -Infinity, k = R / p.refRadius, L = this.life;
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
      if (h < sea + 0.8) {
        // under the sea (Phase 5b): seagrass on the shelf, thinning out with the depth, and a few stones
        const depth = sea - h;
        if (depth > 0.5 && depth < SEA_DEEP && !this.avoid.some((s) => chord(d, s.dir, R) < s.r) && !this.blocked(d)) {
          // seagrass on the flats, fan corals on the shallow reefs, kelp in the deeper water, stones everywhere
          const grass = 0.55 * (1 - smooth(SEA_DEEP * 0.5, SEA_DEEP, depth)) * L.grass;
          const fan = 0.1 * smooth(1, 3, depth) * (1 - smooth(9, 14, depth)) * L.grass;
          const kelpP = 0.07 * smooth(3, 6, depth) * (1 - smooth(SEA_DEEP * 0.6, SEA_DEEP, depth)) * L.grass;
          if (roll < grass) out.push(this.thing(Kind.Tang, d, h, yaw, 0.7 + sr * 0.6, tint, 0));
          else if (roll < grass + fan) out.push(this.thing(Kind.Fan, d, h, yaw, 0.7 + sr * 0.6, tint, 0));
          else if (roll < grass + fan + kelpP) out.push(this.thing(Kind.Kelp, d, h, yaw, 0.8 + sr * 0.5, tint, 0));
          else if (roll < grass + fan + kelpP + 0.03 * L.rocks) out.push(this.thing(Kind.Rock, d, h, yaw, 0.3 + sr * sr * 1.2, tint, 0));
        }
        continue;
      }
      if (this.avoid.some((s) => chord(d, s.dir, R) < s.r) || this.blocked(d)) continue;
      // on the beach only a few palms, on its upper half
      const bw = p.seaLevel !== null ? this.beach(d) : -Infinity;
      if (h - sea < bw) {
        if (h - sea > bw * 0.45 && roll < 0.45 * L.palms) out.push(this.thing(Kind.Palm, d, h, yaw, 0.8 + sr * 0.45, tint, 0));
        continue;
      }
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
        if (roll < L.scree) { kind = Kind.Rock; scale = 0.6 + sr * sr * 2.6; }
      } else {
        const grove = smooth(-0.05, 0.4, f);
        const treeP = ((0.03 + 0.14 * grove) * (1 - 0.75 * dry) + 0.3 * lush * smooth(-0.4, 0.2, f)) * (1 - smooth(260 * k, 340 * k, hs)) * (1 - smooth(0.4, 0.6, slope)) * L.trees;
        const bushP = (0.05 + 0.1 * lush + smooth(-0.2, 0.3, f) * 0.08) * (1 - 0.5 * dry) * L.bushes;
        const grassP = 0.45 * (1 - smooth(0.3, 0.55, slope)) * L.grass;
        const rockP = (0.03 + 0.05 * dry) * L.rocks;
        // palms in a strip behind the beach; glow plants at forest edges and on wet meadows
        const palmP = p.seaLevel === null ? 0 : 0.35 * (1 - smooth(bw, bw + 10 * k, hs)) * (1 - 0.7 * dry) * L.palms;
        const glowP = (0.03 + 0.09 * lush * (1 - smooth(0.1, 0.5, Math.abs(f - 0.05) * 2))) * (1 - 0.7 * dry) * (1 - smooth(0.3, 0.5, slope)) * L.glow;
        let at = treeP;
        if (roll < at) {
          // the wetter, the more of the trees are forest trees (roll / treeP is even in 0..1)
          kind = roll / treeP < (lush * 0.9 * L.forest) ? Kind.Forest : Kind.Tree;
          scale = kind === Kind.Forest ? 0.75 + sr * 0.6 : 0.7 + sr * 0.7;
        } else if (roll < (at += palmP)) { kind = Kind.Palm; scale = 0.8 + sr * 0.45; }
        else if (roll < (at += glowP)) { kind = Kind.Glow; scale = 0.8 + sr * 0.5; }
        else if (roll < (at += bushP)) { kind = Kind.Bush; scale = 0.6 + sr * 0.9; }
        else if (roll < (at += grassP)) { kind = Kind.Grass; scale = 0.7 + sr * 0.8; }
        else if (roll < (at += rockP)) { kind = Kind.Rock; scale = 0.3 + sr * sr * 1.4; }
      }
      if (kind === null) continue;
      out.push(this.thing(kind, d, h, yaw, scale, tint, dry));
    }
    return out;
  }

  private thing(kind: Kind, d: Dir, h: number, yaw: number, scale: number, tint: number, dry: number): Thing {
    const rr = this.p.radius + h - (kind === Kind.Rock ? scale * 0.3 : 0.05);
    return { kind, x: d.x * rr, y: d.y * rr, z: d.z * rr, yaw, scale, tint, dry };
  }

  private rebuild(eye: Vector3) {
    this.dirty = false;
    const up = eye.clone().normalize();
    this.anchor.copy(up).multiplyScalar(this.p.radius + this.ground.height(up));
    this.group.position.copy(this.anchor);
    const counts = ALL_KINDS.map(() => 0);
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
        if (t.kind === Kind.Glow) this.glowMesh.setMatrixAt(idx, m);
        // brightness, and in the dry the green turns yellow-olive (grass fully, bushes and crowns a little)
        const b = 0.82 + t.tint * 0.3, dy = t.dry * (t.kind === Kind.Grass ? 1 : t.kind === Kind.Rock ? 0 : 0.45);
        // the trail (Plan 3.6): near the Cartographers' place plants turn pale violet, and the glowing ones shine more
        const sp = this.trail ? 1 - smooth(60, 220, chord(dir, this.trail, this.p.radius)) : 0;
        const g = t.kind === Kind.Glow ? 1 + 0.9 * sp : 1;
        mesh.setColorAt(idx, col.setRGB(g * b * (1 + 0.9 * dy + 0.25 * sp), g * b * (1 + 0.05 * dy - 0.1 * sp), g * b * (1 - 0.45 * dy + 0.5 * sp)));
        if (spec.collide && dist < 120) {
          this.colliders.push({ center: pos.clone().addScaledVector(dir, spec.collideY * t.scale), radius: spec.collide * t.scale });
        }
      }
    }
    // upload only the part in use: the buffers hold room for 23 000 things (1.5 MB), and sending all of it
    // each time took up to 30 ms in one frame
    const all: [InstancedMesh, number][] = [...this.meshes.map((mesh, kind): [InstancedMesh, number] => [mesh, counts[kind]]), [this.glowMesh, counts[Kind.Glow]]];
    for (const [mesh, count] of all) {
      mesh.count = count;
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        if (!attr) continue;
        attr.clearUpdateRanges();
        if (!count) continue;
        attr.addUpdateRange(0, count * attr.itemSize);
        attr.needsUpdate = true;
      }
    }
  }
}
