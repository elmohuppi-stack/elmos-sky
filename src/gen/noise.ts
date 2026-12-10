// Seeded random numbers, 3D simplex noise and fractal sums. Taken from Oliversum (src/world/noise.ts)
// and trimmed for determinism: only + − × ÷, Math.floor, Math.sqrt, Math.abs and Math.imul, which IEEE 754
// fixes to the last bit, so every browser gets the same heights. No three.js, no DOM.

export type Rng = () => number;
export type Noise3 = (x: number, y: number, z: number) => number;

/** mulberry32: small, fast, integer based */
export function rng(seed: number): Rng {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const G3 = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
const F3 = 1 / 3;
const Gk = 1 / 6;
// kernel radius² 0.5: with the often quoted 0.6 the kernels reach past their simplex and the noise jumps
// at cell borders, which shows up as small cliffs in the terrain (found in Oliversum)
const NOISE_SCALE = 75;

/** 3D simplex noise (after Stefan Gustavson), about -1..1, permutation from the seed */
export function simplex3(seed: number): Noise3 {
  const r = rng(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  const perm = new Uint8Array(512);
  const pm12 = new Uint8Array(512);
  for (let i = 0; i < 512; i++) {
    perm[i] = p[i & 255];
    pm12[i] = perm[i] % 12;
  }

  return (x, y, z) => {
    const s = (x + y + z) * F3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s);
    const t = (i + j + k) * Gk;
    const x0 = x - (i - t), y0 = y - (j - t), z0 = z - (k - t);
    let i1: number, j1: number, k1: number, i2: number, j2: number, k2: number;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else {
      if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
      else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
      else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    }
    const x1 = x0 - i1 + Gk, y1 = y0 - j1 + Gk, z1 = z0 - k1 + Gk;
    const x2 = x0 - i2 + 2 * Gk, y2 = y0 - j2 + 2 * Gk, z2 = z0 - k2 + 2 * Gk;
    const x3 = x0 - 1 + 3 * Gk, y3 = y0 - 1 + 3 * Gk, z3 = z0 - 1 + 3 * Gk;
    const ii = i & 255, jj = j & 255, kk = k & 255;
    let n = 0, tt: number, g: number;
    tt = 0.5 - x0 * x0 - y0 * y0 - z0 * z0;
    if (tt > 0) { g = pm12[ii + perm[jj + perm[kk]]] * 3; tt *= tt; n += tt * tt * (G3[g] * x0 + G3[g + 1] * y0 + G3[g + 2] * z0); }
    tt = 0.5 - x1 * x1 - y1 * y1 - z1 * z1;
    if (tt > 0) { g = pm12[ii + i1 + perm[jj + j1 + perm[kk + k1]]] * 3; tt *= tt; n += tt * tt * (G3[g] * x1 + G3[g + 1] * y1 + G3[g + 2] * z1); }
    tt = 0.5 - x2 * x2 - y2 * y2 - z2 * z2;
    if (tt > 0) { g = pm12[ii + i2 + perm[jj + j2 + perm[kk + k2]]] * 3; tt *= tt; n += tt * tt * (G3[g] * x2 + G3[g + 1] * y2 + G3[g + 2] * z2); }
    tt = 0.5 - x3 * x3 - y3 * y3 - z3 * z3;
    if (tt > 0) { g = pm12[ii + 1 + perm[jj + 1 + perm[kk + 1]]] * 3; tt *= tt; n += tt * tt * (G3[g] * x3 + G3[g + 1] * y3 + G3[g + 2] * z3); }
    return NOISE_SCALE * n;
  };
}

/** fractal sum, about -1..1 */
export function fbm(n: Noise3, x: number, y: number, z: number, oct: number, freq: number, gain = 0.5): number {
  let sum = 0, amp = 1, norm = 0, f = freq;
  for (let o = 0; o < oct; o++) {
    sum += n(x * f, y * f, z * f) * amp;
    norm += amp;
    amp *= gain;
    f *= 2.03;
  }
  return sum / norm;
}

/**
 * mountain ridges, 0..1: soft-crested ridges whose detail grows on the ridges, not in the valleys.
 * Weak fine octaves keep the slopes walkable (from Oliversum).
 */
export function ridges(n: Noise3, x: number, y: number, z: number, oct: number, freq: number, gain = 0.28, soft = 0.15): number {
  let sum = 0, amp = 1, norm = 0, f = freq, w = 1;
  for (let o = 0; o < oct; o++) {
    const r = n(x * f, y * f, z * f);
    const v = (1 - (Math.sqrt(r * r + soft * soft) - soft)) * w;
    w = Math.min(1, v * 1.4);
    sum += v * amp;
    norm += amp;
    amp *= gain;
    f *= 2.07;
  }
  return sum / norm;
}

/** a seeded hash of an integer cell, 0..1; n picks one of several independent values per cell */
export function hash3(seed: number, i: number, j: number, k: number, n: number): number {
  let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(k, 0x1b873593) ^ Math.imul(seed * 31 + n, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (x: number, a: number, b: number): number => (x < a ? a : x > b ? b : x);
