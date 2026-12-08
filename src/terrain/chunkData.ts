// The data of one terrain chunk as plain arrays: positions relative to the chunk centre, normals and
// colours, with skirts. Pure and without the scene, so a worker (terrain.worker.ts) works it out the same
// way as the main thread; only turning the arrays into a mesh happens there. Split like this after
// Oliversum (src/world/chunkData.ts).
import { Color, SRGBColorSpace, Vector3 } from 'three';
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

export const FACES: [number[], number[], number[]][] = [
  [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];

/** cells per chunk edge */
export const N = 32;
const G = N + 1, SKIRT = 4 * N, COUNT = G * G + SKIRT;

/** unit direction for face coordinates a, b in -1..1; the tan warp gives more even cells than a plain cube.
 *  Math.tan is fine here: it only moves vertices, the height at a direction stays exact. */
export function dirAt(face: number, a: number, b: number, out: Vector3): Vector3 {
  const [n, u, v] = FACES[face];
  const ta = Math.tan((a * Math.PI) / 4), tb = Math.tan((b * Math.PI) / 4);
  return out.set(n[0] + u[0] * ta + v[0] * tb, n[1] + u[1] * ta + v[1] * tb, n[2] + u[2] * ta + v[2] * tb).normalize();
}

/** where a chunk lies: face, corner and size in face coordinates, centre on the ground and edge length */
export interface ChunkSpec {
  face: number;
  u: number;
  v: number;
  size: number;
  center: [number, number, number];
  /** metres */
  edge: number;
}

export interface ChunkArrays {
  pos: Float32Array;
  nor: Float32Array;
  col: Float32Array;
  /** bounding sphere around the chunk centre, metres (so the main thread need not work it out) */
  radius: number;
}

/** the buffers of the arrays, to hand them over from a worker without copying */
export const transferOf = (a: ChunkArrays): ArrayBuffer[] => [a.pos.buffer, a.nor.buffer, a.col.buffer] as ArrayBuffer[];

/** the border of the grid, once around, for the skirts */
const BORDER: number[] = (() => {
  const b: number[] = [];
  for (let i = 0; i < N; i++) b.push(i);
  for (let j = 0; j < N; j++) b.push(j * G + N);
  for (let i = N; i > 0; i--) b.push(N * G + i);
  for (let j = N; j > 0; j--) b.push(j * G);
  return b;
})();

/** the triangles are the same in every chunk: the grid, then the skirts drawn from both sides */
let indexTemplate: Uint16Array | null = null;
export function chunkIndices(): Uint16Array {
  if (indexTemplate) return indexTemplate;
  const idx: number[] = [];
  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const q = j * G + i;
      idx.push(q, q + 1, q + G, q + 1, q + G + 1, q + G);
    }
  }
  for (let b = 0; b < SKIRT; b++) {
    const g0 = BORDER[b], g1 = BORDER[(b + 1) % SKIRT], s0 = G * G + b, s1 = G * G + ((b + 1) % SKIRT);
    idx.push(g0, g1, s1, g0, s1, s0, g0, s1, g1, g0, s0, s1);
  }
  return (indexTemplate = new Uint16Array(idx));
}

export function chunkData(src: TerrainSource, c: ChunkSpec): ChunkArrays {
  const M = N + 3; // grid plus one ring outside for the normals
  const P = new Float64Array(M * M * 3), D = new Float64Array(M * M * 3), H = new Float64Array(M * M);
  const st = c.size / N, d = new Vector3(), col3 = new Color();
  for (let j = 0; j < M; j++) {
    for (let i = 0; i < M; i++) {
      dirAt(c.face, c.u + (i - 1) * st, c.v + (j - 1) * st, d);
      const h = src.height(d), r = src.radius + h, k = j * M + i;
      H[k] = h;
      D[k * 3] = d.x; D[k * 3 + 1] = d.y; D[k * 3 + 2] = d.z;
      P[k * 3] = d.x * r; P[k * 3 + 1] = d.y * r; P[k * 3 + 2] = d.z * r;
    }
  }
  const pos = new Float32Array(COUNT * 3), nor = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
  const [ox, oy, oz] = c.center;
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
      col3.setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace).toArray(col, o);
    }
  }
  // skirts: a copy of the border, pulled down towards the centre
  const depth = (c.edge / N) * 2 + 2;
  BORDER.forEach((g, b) => {
    const o = (G * G + b) * 3, s = g * 3;
    const wx = pos[s] + ox, wy = pos[s + 1] + oy, wz = pos[s + 2] + oz;
    const len = Math.hypot(wx, wy, wz);
    pos[o] = pos[s] - (wx / len) * depth;
    pos[o + 1] = pos[s + 1] - (wy / len) * depth;
    pos[o + 2] = pos[s + 2] - (wz / len) * depth;
    for (let a = 0; a < 3; a++) {
      nor[o + a] = nor[s + a];
      col[o + a] = col[s + a];
    }
  });
  let r2 = 0;
  for (let o = 0; o < pos.length; o += 3) r2 = Math.max(r2, pos[o] * pos[o] + pos[o + 1] * pos[o + 1] + pos[o + 2] * pos[o + 2]);
  return { pos, nor, col, radius: Math.sqrt(r2) };
}
