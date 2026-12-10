// Light scattered in a planet's air (Phase 2): Rayleigh for the blue of the sky and the red of low sun,
// Mie for the glow round the sun, the planet's own shadow for the night side. One model, twice: in GLSL
// for the air shell (render/sky.ts) and in TypeScript for what the CPU sets each frame (fog colour, sun
// and sky light, when the stars come out). Both must stay alike, line by line.
//
// The air thins with height as exp(-h / H). Along the view ray 8 samples; from each sample the way to the
// sun is not walked but estimated with the Chapman function (Schüler's approximation, also below the
// local horizon), which is cheap and smooth. Positions are relative to the planet's centre, in metres.
// Presentation only: none of this needs to be deterministic.
import { Vector3 } from 'three';
import type { PlanetData } from '../data/types';

export interface Air {
  /** ground (sea level), top of the air, scale height, m */
  ground: number;
  top: number;
  height: number;
  /** scattering per metre at the ground: Rayleigh per colour, Mie (haze); absorption by ozone per colour */
  rayleigh: [number, number, number];
  mie: number;
  ozone: [number, number, number];
  /** how much the haze scatters forward (Mie g), how bright the sun is, how bright the result is shown */
  g: number;
  sun: number;
  exposure: number;
  /** the way of low sunlight through the air as over a planet this many times larger; haze over the ground from outside */
  sunset: number;
  groundHaze: number;
  /** light scattered more than once, as a share of the sun: the blue sky lights the air too */
  multi: number;
}

/** the air of a planet from its data, or null for an airless body */
export function airOf(p: PlanetData): Air | null {
  const a = p.sky.air;
  if (!a || p.airless) return null;
  const k = p.radius / p.refRadius;
  const H = a.height * k, ground = p.radius + (p.seaLevel ?? 0);
  return {
    ground, top: ground + H * 6, height: H,
    // optical depth straight up = scattering at the ground × scale height
    rayleigh: [a.rayleigh[0] / H, a.rayleigh[1] / H, a.rayleigh[2] / H],
    mie: a.haze / H,
    // ozone swallows orange and green, hardly blue (Chappuis band): the sky away from a low sun stays blue
    ozone: [(a.ozone * 0.35) / H, a.ozone / H, (a.ozone * 0.045) / H],
    g: 0.76, sun: a.sun, exposure: a.exposure, sunset: a.sunset, groundHaze: a.groundHaze, multi: a.multi,
  };
}

export type V3 = [number, number, number];
const STEPS = 8;
const MIE_EXT = 1.1;

/** where a ray o + t·d meets a sphere round the centre: [near, far], or null */
function sphere(o: V3, d: V3, r: number): [number, number] | null {
  const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2];
  const c = o[0] * o[0] + o[1] * o[1] + o[2] * o[2] - r * r;
  const h = b * b - c;
  if (h < 0) return null;
  const s = Math.sqrt(h);
  return [-b - s, -b + s];
}

/** the Chapman function: how much longer the way to the sun is than straight up, x = r / H, mu = cos of the sun's angle from straight up */
function chapman(x: number, mu: number): number {
  const c = Math.sqrt(1.5707963 * x);
  if (mu >= 0) return c / ((c - 1) * mu + 1);
  const q = Math.sqrt(Math.max(0, 1 - mu * mu));
  const cq = Math.sqrt(1.5707963 * x * q);
  return 2 * Math.exp(x - x * q) * cq - c / ((c - 1) * -mu + 1);
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** light scattered towards o along the ray o + t·d (d and sun unit vectors), and how much of what lies
 * behind still comes through (per colour); light in units of the sun, not yet exposed */
export function scatter(air: Air, o: V3, d: V3, sun: V3): { light: V3; through: V3 } {
  const through: V3 = [1, 1, 1];
  const a = sphere(o, d, air.top);
  if (!a || a[1] < 0) return { light: [0, 0, 0], through };
  const t0 = Math.max(a[0], 0);
  let t1 = a[1];
  const g = sphere(o, d, air.ground);
  if (g && g[0] > 0) t1 = Math.min(t1, g[0]);
  if (t1 <= t0) return { light: [0, 0, 0], through };
  const ds = (t1 - t0) / STEPS, H = air.height, R = air.rayleigh, M = air.mie, Z = air.ozone;
  const ext: V3 = [R[0] + M * MIE_EXT + Z[0], R[1] + M * MIE_EXT + Z[1], R[2] + M * MIE_EXT + Z[2]];
  let odV = 0;
  const acc: V3 = [0, 0, 0], amb: V3 = [0, 0, 0];
  for (let i = 0; i < STEPS; i++) {
    const t = t0 + ds * (i + 0.5);
    const px = o[0] + d[0] * t, py = o[1] + d[1] * t, pz = o[2] + d[2] * t;
    const r = Math.sqrt(px * px + py * py + pz * pz);
    const dens = Math.exp(-(r - air.ground) / H);
    const step = dens * ds;
    odV += step * 0.5;
    const mu = (px * sun[0] + py * sun[1] + pz * sun[2]) / r;
    // in the planet's shadow no sunlight arrives; soft over four scale heights into the shadow (a hard edge
    // looks like a fault), and only into it, or the light would jump where the sun stands at right angles
    const lit = mu > 0 ? 1 : smoothstep(-4 * H, 0, r * Math.sqrt(Math.max(0, 1 - mu * mu)) - air.ground);
    if (lit > 0) {
      const odS = dens * H * chapman((r / H) * air.sunset, mu);
      for (let c = 0; c < 3; c++) acc[c] += lit * Math.exp(-ext[c] * (odV + odS)) * step;
    }
    // light of the sky itself, from above, as long as the sky over this point is still lit (fades through dusk)
    const sky = Math.min(1, Math.max(0, mu * 3 + 0.35));
    if (sky > 0) for (let c = 0; c < 3; c++) amb[c] += sky * Math.exp(-ext[c] * odV) * step;
    odV += step * 0.5;
  }
  for (let c = 0; c < 3; c++) through[c] = Math.exp(-ext[c] * odV);
  const cosT = d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2];
  const phR = 0.0596831 * (1 + cosT * cosT);
  const g2 = air.g * air.g;
  const phM = (0.1193662 * (1 - g2) * (1 + cosT * cosT)) / ((2 + g2) * Math.pow(1 + g2 - 2 * air.g * cosT, 1.5));
  const light: V3 = [0, 0, 0];
  for (let c = 0; c < 3; c++) light[c] = air.sun * (acc[c] * (R[c] * phR + M * phM) + amb[c] * air.multi * R[c] * 0.0795775);
  return { light, through };
}

/** what the screen shows of scattered light: brighter light saturates softly instead of clipping (linear
 * colour, 0..1). Measured on the brightest channel, so the hue stays: a bright red sky near the low sun
 * stays orange instead of turning white */
export function exposed(air: Air, light: V3): V3 {
  const m = Math.max(light[0], light[1], light[2], 1e-6);
  const f = (1 - Math.exp(-m * air.exposure)) / m;
  return [light[0] * f, light[1] * f, light[2] * f];
}

/** the same model for the shaders: needs the uniforms below, gives scatter() and exposed() */
export const SCATTER_GLSL = `
uniform float uGround, uTop, uH, uMie, uG, uSunI, uExposure, uSunset, uGroundHaze, uMulti;
uniform vec3 uRay, uOzone;
vec2 airSphere(vec3 o, vec3 d, float r) {
  float b = dot(o, d), c = dot(o, o) - r * r, h = b * b - c;
  if (h < 0.0) return vec2(1e30, -1e30);
  h = sqrt(h);
  return vec2(-b - h, -b + h);
}
float chapman(float x, float mu) {
  float c = sqrt(1.5707963 * x);
  if (mu >= 0.0) return c / ((c - 1.0) * mu + 1.0);
  float q = sqrt(max(0.0, 1.0 - mu * mu));
  float cq = sqrt(1.5707963 * x * q);
  return 2.0 * exp(x - x * q) * cq - c / ((c - 1.0) * -mu + 1.0);
}
vec3 scatter(vec3 o, vec3 d, vec3 sun, out vec3 through) {
  through = vec3(1.0);
  vec2 a = airSphere(o, d, uTop);
  if (a.x > a.y || a.y < 0.0) return vec3(0.0);
  float t0 = max(a.x, 0.0), t1 = a.y;
  vec2 g = airSphere(o, d, uGround);
  if (g.x <= g.y && g.x > 0.0) t1 = min(t1, g.x);
  if (t1 <= t0) return vec3(0.0);
  float ds = (t1 - t0) / 8.0;
  vec3 ext = uRay + vec3(uMie * 1.1) + uOzone;
  float odV = 0.0;
  vec3 acc = vec3(0.0), amb = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    vec3 p = o + d * (t0 + ds * (float(i) + 0.5));
    float r = length(p);
    float dens = exp(-(r - uGround) / uH);
    float st = dens * ds;
    odV += st * 0.5;
    float mu = dot(p, sun) / r;
    float lit = mu > 0.0 ? 1.0 : smoothstep(-4.0 * uH, 0.0, r * sqrt(max(0.0, 1.0 - mu * mu)) - uGround);
    if (lit > 0.0) {
      float odS = dens * uH * chapman(r / uH * uSunset, mu);
      acc += lit * exp(-ext * (odV + odS)) * st;
    }
    float sky = clamp(mu * 3.0 + 0.35, 0.0, 1.0);
    if (sky > 0.0) amb += sky * exp(-ext * odV) * st;
    odV += st * 0.5;
  }
  through = exp(-ext * odV);
  float cosT = dot(d, sun);
  float phR = 0.0596831 * (1.0 + cosT * cosT);
  float g2 = uG * uG;
  float phM = 0.1193662 * (1.0 - g2) * (1.0 + cosT * cosT) / ((2.0 + g2) * pow(1.0 + g2 - 2.0 * uG * cosT, 1.5));
  return uSunI * (acc * (uRay * phR + uMie * phM) + amb * uMulti * uRay * 0.0795775);
}
vec3 exposed(vec3 light) {
  float m = max(max(light.r, light.g), max(light.b, 1e-6));
  return light * ((1.0 - exp(-m * uExposure)) / m);
}
// less haze where the ray goes down onto the ground, fading out towards the planet's edge
float groundHaze(vec3 o, vec3 d) {
  float b = dot(o, d);
  float closest = b < 0.0 ? sqrt(max(0.0, dot(o, o) - b * b)) : length(o);
  return mix(uGroundHaze, 1.0, smoothstep(uGround - 2.0 * uH, uGround + uH, closest));
}
`;

/** the uniforms SCATTER_GLSL needs, for a ShaderMaterial */
export function scatterUniforms(air: Air) {
  return {
    uGround: { value: air.ground }, uTop: { value: air.top }, uH: { value: air.height }, uMie: { value: air.mie },
    uG: { value: air.g }, uSunI: { value: air.sun }, uExposure: { value: air.exposure },
    uSunset: { value: air.sunset }, uGroundHaze: { value: air.groundHaze }, uMulti: { value: air.multi },
    uRay: { value: new Vector3(...air.rayleigh) }, uOzone: { value: new Vector3(...air.ozone) },
  };
}
