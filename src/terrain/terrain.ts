// Terrain mesh of a body with level of detail, taken from Oliversum (src/world/terrain.ts). Each of the six
// cube-sphere faces is a quadtree of chunks with 32 × 32 cells. Near the camera chunks split down to about
// 1 m between vertices, far away a whole face is one chunk. Heights come from the same function the
// collision uses. Cracks between levels are hidden by skirts hanging down under every edge.
// Chunk geometry is stored relative to the chunk centre, never relative to the planet centre.
// Still built on the main thread with a time budget per frame; the worker is the next step.
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, SRGBColorSpace, Vector3, type Material } from 'three';
import type { Dir } from '../gen/vec';

export type RGB = [number, number, number];

/** what the terrain needs from a body */
export interface TerrainSource {
  radius: number;
  /** metres over the base radius */
  height(d: Dir): number;
  /** colour (sRGB 0..1) from direction, height and slope (0 flat .. 1 vertical) */
  color(d: Dir, h: number, slope: number): RGB;
}

const FACES: [number[], number[], number[]][] = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];

/** cells per chunk edge */
const N = 32;
/** a chunk splits when the camera is closer than SPLIT × its edge length, and merges again beyond MERGE × */
const SPLIT = 2.0;
const MERGE = 2.3;

/** unit direction for face coordinates a, b in -1..1; the tan warp gives more even cells than a plain cube.
 *  Math.tan is fine here: it only moves vertices, the height at a direction stays exact. */
function dirAt(face: number, a: number, b: number, out: Vector3): Vector3 {
  const [n, u, v] = FACES[face];
  const ta = Math.tan((a * Math.PI) / 4), tb = Math.tan((b * Math.PI) / 4);
  return out.set(n[0] + u[0] * ta + v[0] * tb, n[1] + u[1] * ta + v[1] * tb, n[2] + u[2] * ta + v[2] * tb).normalize();
}

interface Chunk {
  face: number;
  level: number;
  /** corner and size in face coordinates */
  u: number;
  v: number;
  size: number;
  /** centre on the ground, planet frame */
  center: Vector3;
  /** edge length, metres */
  edge: number;
  mesh: Mesh | null;
  children: Chunk[] | null;
}

export class Terrain {
  readonly group = new Group();
  readonly maxLevel: number;
  private roots: Chunk[];
  private queue = new Set<Chunk>();
  private cam = new Vector3();
  private col = new Color();

  /** by default splits down to about 1 m between vertices (level 8 on Mira with 5 km radius) */
  constructor(private src: TerrainSource, private mat: Material, maxLevel?: number) {
    this.maxLevel = maxLevel ?? Math.max(2, Math.round(Math.log2((src.radius * Math.PI) / 2 / N)));
    this.roots = FACES.map((_, f) => this.chunk(f, 0, -1, -1, 2));
  }

  /** number of chunks with a mesh, visible ones, the finest level drawn and the queue; for the debug panel */
  stats() {
    let meshes = 0, finest = 0, visible = 0;
    const walk = (c: Chunk) => {
      if (c.mesh) {
        meshes++;
        if (c.mesh.visible) {
          visible++;
          finest = Math.max(finest, c.level);
        }
      }
      c.children?.forEach(walk);
    };
    this.roots.forEach(walk);
    return { meshes, visible, finest, queued: this.queue.size };
  }

  /** call every frame with the camera position in the planet frame; builds chunks for at most budgetMs */
  update(cam: Vector3, budgetMs = 4) {
    this.cam.copy(cam);
    for (const r of this.roots) this.resolve(r);
    this.build(budgetMs);
  }

  /** builds everything needed around cam at once, for the start */
  prebuild(cam: Vector3) {
    this.cam.copy(cam);
    for (let i = 0; i < 40; i++) {
      for (const r of this.roots) this.resolve(r);
      if (!this.queue.size) break;
      this.build(Infinity);
    }
  }

  dispose() {
    for (const r of this.roots) this.disposeChunk(r);
    this.queue.clear();
  }

  private chunk(face: number, level: number, u: number, v: number, size: number): Chunk {
    const d = dirAt(face, u + size / 2, v + size / 2, new Vector3());
    const r = this.src.radius + this.src.height(d);
    return {
      face, level, u, v, size,
      center: d.multiplyScalar(r),
      edge: (this.src.radius * Math.PI) / 2 / 2 ** level,
      mesh: null,
      children: null,
    };
  }

  /** decides what to draw; returns whether the chunk's area is covered by visible meshes */
  private resolve(c: Chunk): boolean {
    const dist = c.center.distanceTo(this.cam);
    const split = c.level < this.maxLevel && dist < c.edge * (c.children ? MERGE : SPLIT);
    if (split) {
      if (!c.children) {
        const h = c.size / 2;
        c.children = [
          this.chunk(c.face, c.level + 1, c.u, c.v, h), this.chunk(c.face, c.level + 1, c.u + h, c.v, h),
          this.chunk(c.face, c.level + 1, c.u, c.v + h, h), this.chunk(c.face, c.level + 1, c.u + h, c.v + h, h),
        ];
      }
      let all = true;
      for (const ch of c.children) if (!this.resolve(ch)) all = false;
      if (all) {
        if (c.mesh) c.mesh.visible = false;
        return true;
      }
      // children not ready yet: draw this chunk meanwhile
      this.hideBelow(c);
      if (c.mesh) {
        c.mesh.visible = true;
        return true;
      }
      this.queue.add(c);
      return false;
    }
    if (c.children) {
      // merge once this chunk has its own mesh; until then the children keep drawing
      if (!c.mesh) {
        this.queue.add(c);
        return this.covered(c);
      }
      for (const ch of c.children) this.disposeChunk(ch);
      c.children = null;
    }
    if (c.mesh) {
      c.mesh.visible = true;
      return true;
    }
    this.queue.add(c);
    return false;
  }

  private covered(c: Chunk): boolean {
    if (c.mesh?.visible) return true;
    return !!c.children && c.children.every((ch) => this.covered(ch));
  }

  private hideBelow(c: Chunk) {
    for (const ch of c.children ?? []) {
      if (ch.mesh) ch.mesh.visible = false;
      this.hideBelow(ch);
    }
  }

  private disposeChunk(c: Chunk) {
    for (const ch of c.children ?? []) this.disposeChunk(ch);
    c.children = null;
    this.queue.delete(c);
    if (c.mesh) {
      this.group.remove(c.mesh);
      c.mesh.geometry.dispose();
      c.mesh = null;
    }
  }

  private build(budgetMs: number) {
    if (!this.queue.size) return;
    const list = [...this.queue].sort((a, b) => a.center.distanceToSquared(this.cam) - b.center.distanceToSquared(this.cam));
    const t0 = performance.now();
    for (const c of list) {
      this.queue.delete(c);
      if (!c.mesh) this.make(c);
      if (performance.now() - t0 > budgetMs) break;
    }
  }

  private make(c: Chunk) {
    const src = this.src, M = N + 3; // grid plus one ring outside for the normals
    const P = new Float64Array(M * M * 3), D = new Float64Array(M * M * 3), H = new Float64Array(M * M);
    const st = c.size / N, d = new Vector3();
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < M; i++) {
        dirAt(c.face, c.u + (i - 1) * st, c.v + (j - 1) * st, d);
        const h = src.height(d), r = src.radius + h, k = j * M + i;
        H[k] = h;
        D[k * 3] = d.x; D[k * 3 + 1] = d.y; D[k * 3 + 2] = d.z;
        P[k * 3] = d.x * r; P[k * 3 + 1] = d.y * r; P[k * 3 + 2] = d.z * r;
      }
    }
    const G = N + 1, skirt = 4 * N, count = G * G + skirt;
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
    const ox = c.center.x, oy = c.center.y, oz = c.center.z;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const k = (j + 1) * M + (i + 1), o = (j * G + i) * 3;
        const ax = P[(k + 1) * 3] - P[(k - 1) * 3], ay = P[(k + 1) * 3 + 1] - P[(k - 1) * 3 + 1], az = P[(k + 1) * 3 + 2] - P[(k - 1) * 3 + 2];
        const bx = P[(k + M) * 3] - P[(k - M) * 3], by = P[(k + M) * 3 + 1] - P[(k - M) * 3 + 1], bz = P[(k + M) * 3 + 2] - P[(k - M) * 3 + 2];
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        const dx = D[k * 3], dy = D[k * 3 + 1], dz = D[k * 3 + 2];
        const l = Math.hypot(nx, ny, nz) * (nx * dx + ny * dy + nz * dz < 0 ? -1 : 1);
        nx /= l; ny /= l; nz /= l;
        pos[o] = P[k * 3] - ox; pos[o + 1] = P[k * 3 + 1] - oy; pos[o + 2] = P[k * 3 + 2] - oz;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
        d.set(dx, dy, dz);
        const rgb = src.color(d, H[k], 1 - Math.max(0, nx * dx + ny * dy + nz * dz));
        this.col.setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
        this.col.toArray(col, o);
      }
    }
    const idx: number[] = [];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const q = j * G + i;
        idx.push(q, q + 1, q + G, q + 1, q + G + 1, q + G);
      }
    }
    // skirts: a copy of the border, pulled down towards the centre, both sides drawn
    const border: number[] = [];
    for (let i = 0; i < N; i++) border.push(i);
    for (let j = 0; j < N; j++) border.push(j * G + N);
    for (let i = N; i > 0; i--) border.push(N * G + i);
    for (let j = N; j > 0; j--) border.push(j * G);
    const depth = (c.edge / N) * 2 + 2;
    border.forEach((g, b) => {
      const o = (G * G + b) * 3, s = g * 3;
      const len = Math.hypot(pos[s] + ox, pos[s + 1] + oy, pos[s + 2] + oz);
      for (let a = 0; a < 3; a++) {
        const w = [ox, oy, oz][a];
        pos[o + a] = pos[s + a] - ((pos[s + a] + w) / len) * depth;
        nor[o + a] = nor[s + a];
        col[o + a] = col[s + a];
      }
    });
    for (let b = 0; b < skirt; b++) {
      const g0 = border[b], g1 = border[(b + 1) % skirt], s0 = G * G + b, s1 = G * G + ((b + 1) % skirt);
      idx.push(g0, g1, s1, g0, s1, s0, g0, s1, g1, g0, s0, s1);
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(pos, 3));
    geo.setAttribute('normal', new BufferAttribute(nor, 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    const m = new Mesh(geo, this.mat);
    m.position.copy(c.center);
    m.receiveShadow = true;
    m.castShadow = true;
    m.visible = false;
    c.mesh = m;
    this.group.add(m);
  }
}
