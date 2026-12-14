// The sky as seen from the home planet: the stars, the sun itself and the far planets as small lit discs
// on a dome, and over them the home planet's air as a shell with light scattered in it (render/scatter.ts):
// blue by day, red and orange at low sun, dark on the night side, from space a glowing edge and a haze over
// the day side. The same model gives the CPU the colours of fog, sunlight and sky light. A planet without
// air data keeps the old dome from horizon to zenith colour, which fades with height (atm 1 on the ground,
// 0 above the planet's sky.top).
// Everything far sits on a sphere of SKY_R round the camera (the camera is the origin), is drawn first,
// without depth, and the terrain simply covers it. Near bodies such as Pip are real bodies with terrain (world/world.ts).
// Own GLSL shaders (WebGL until v1.0, OPEN_QUESTIONS); the planets' far look is a stand-in until phase 2.
import {
  AddEquation, AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, CustomBlending, Float32BufferAttribute, FrontSide,
  Group, Mesh, OneFactor, Points, PointsMaterial, Quaternion, ShaderMaterial, SphereGeometry, SrcAlphaFactor, Sprite, SpriteMaterial, Vector3,
} from 'three';
import type { PlanetData, SystemData } from '../data/types';
import { rng } from '../gen/noise';
import { bodyPosition, bodyVelocity, type OrbitFrame } from '../universe/orbits';
import { gradeUniforms, LOOK_GLSL } from './look';
import { type Air, airOf, exposed, scatter, SCATTER_GLSL, scatterUniforms, type V3 } from './scatter';

/** radius of the sphere the far things sit on, metres; inside the camera's far plane */
export const SKY_R = 60000;
/** smallest angular radius a planet is drawn with, so it stays a visible dot, rad */
const MIN_ANG = 0.0011;

const DOME_V = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const DOME_F = `
uniform vec3 uUp, uSun, uHorizon, uZenith, uSunGlow;
uniform float uAtm, uOldSky;
varying vec3 vDir;
${LOOK_GLSL}
void main() {
  vec3 d = normalize(vDir);
  float e = dot(d, uUp);
  vec3 sky = mix(uHorizon, uZenith, smoothstep(0.0, 0.6, e));
  sky = mix(sky, uHorizon * 0.8, smoothstep(0.0, -0.25, e));
  float s = max(dot(d, uSun), 0.0);
  sky += uSunGlow * (pow(s, 80.0) * 0.45 + pow(s, 10.0) * 0.12);
  // in space the glow round the sun stays a little: light scattered in the eye, not in the air
  vec3 space = uSunGlow * pow(s, 400.0) * 0.6;
  // with an air shell the dome is space only; the shell lays the sky over it
  gl_FragColor = vec4(mix(space, sky, uAtm * uOldSky), 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb = lookGrade(gl_FragColor.rgb);
}`;

const PLANET_V = `
varying vec3 vN, vW;
void main() {
  vN = normalize(position);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const PLANET_F = `
uniform vec3 uColor, uRim, uSun, uHaze;
uniform float uVis, uHasRim;
varying vec3 vN, vW;
${LOOK_GLSL}
void main() {
  vec3 n = normalize(vN);
  float lit = max(dot(n, uSun), 0.0);
  // soft terminator, a faint night side
  vec3 col = uColor * (0.02 + 0.98 * smoothstep(-0.05, 0.4, lit));
  vec3 v = normalize(-vW);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * uHasRim;
  col += uRim * rim * (0.15 + 0.85 * smoothstep(-0.2, 0.3, dot(n, uSun)));
  gl_FragColor = vec4(mix(uHaze, col, uVis), 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb = lookGrade(gl_FragColor.rgb);
}`;

// the home planet's atmosphere from outside: a glowing rim, lit on the day side; with logarithmic depth
// like the rest of the scene, so the terrain in front of it hides it
export const RIM_V = `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vN, vW;
void main() {
  vN = normalize(position);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
  #include <logdepthbuf_vertex>
}`;
export const RIM_F = `
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor, uSun;
uniform float uShow;
varying vec3 vN, vW;
${LOOK_GLSL}
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = normalize(vN);
  vec3 v = normalize(-vW);
  float f = pow(1.0 - abs(dot(n, v)), 2.2);
  float sd = dot(n, uSun);
  float lit = 0.1 + 0.9 * smoothstep(-0.3, 0.4, sd);
  // dusk: where day turns to night the air glows orange
  float dusk = 1.0 - smoothstep(0.0, 0.35, abs(sd + 0.05));
  vec3 col = mix(uColor, vec3(1.0, 0.45, 0.25), dusk * 0.8);
  gl_FragColor = vec4(col * f * max(lit, dusk * 0.7) * uShow, 1.0);
  #include <colorspace_fragment>
  gl_FragColor.rgb = lookTint(gl_FragColor.rgb);
}`;

// the home planet's air: a shell to the top of the air, light scattered along each view ray (from the
// camera, or from where the ray enters the shell, to the ground or out again). Added to what lies behind,
// which it dims: ONE + SRC_ALPHA blending with the light through as alpha. From inside the shell its back
// faces are drawn, from outside its front faces; the terrain in front hides it (logarithmic depth).
const SHELL_V = `
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
  #include <logdepthbuf_vertex>
}`;
const SHELL_F = `
#include <common>
#include <logdepthbuf_pars_fragment>
uniform vec3 uCam, uSun;
varying vec3 vW;
${SCATTER_GLSL}
${LOOK_GLSL}
void main() {
  #include <logdepthbuf_fragment>
  vec3 through;
  vec3 d = normalize(vW);
  vec3 light = scatter(uCam, d, uSun, through);
  gl_FragColor = vec4(exposed(light) * groundHaze(uCam, d), dot(through, vec3(0.3333)));
  #include <colorspace_fragment>
  // graded so that, added over the graded ground, the sum is graded as a whole (render/look.ts)
  gl_FragColor.rgb = lookOver(gl_FragColor.rgb, gl_FragColor.a);
}`;

/** what the air does to the light where the camera is, for the CPU: fog, sun and sky light, star visibility */
export interface AirLight {
  /** colour of the haze towards the horizon in the view direction (linear) */
  fog: Color;
  /** how much sunlight gets through to the camera, per colour, 0 in the planet's shadow */
  sun: Color;
  /** colour of the sky straight up (linear) */
  zenith: Color;
  /** 0 at night or in space .. 1 at noon: how bright the sky is */
  day: number;
}

interface FarPlanet {
  id: string;
  radius: number;
  mesh: Mesh;
  mat: ShaderMaterial;
  /** the home planet itself: it sits at the origin of the home frame, not on a circle */
  home: boolean;
}

/** a planet with real ground is drawn as a body within this distance, and as a disc beyond it (metres) */
export const DISC_FROM = 150000;

/**
 * The air of a planet without a scattering model (Dorn, Esse, Glas) while one is at it or near it: the dome
 * takes its colours, up and fade instead of the home planet's. main.ts computes them every frame.
 */
export interface LocalSky {
  up: Vector3;
  horizon: Color;
  zenith: Color;
  /** 1 on the ground .. 0 in space */
  atm: number;
  /** 0..1: how many stars show (night, or high up) */
  stars: number;
}

/** the thin glowing edge round a planet with plain air, as seen from space (the old rim, for any body) */
export class PlainRim {
  readonly mesh: Mesh;
  private mat: ShaderMaterial;

  constructor(radius: number, color: number) {
    this.mat = new ShaderMaterial({
      vertexShader: RIM_V, fragmentShader: RIM_F, side: FrontSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
      uniforms: { uColor: { value: new Color(color) }, uSun: { value: new Vector3(1, 0, 0) }, uShow: { value: 0 }, ...gradeUniforms },
    });
    // a thin shell that hugs the planet (the real air is far thicker than looks right)
    this.mesh = new Mesh(new SphereGeometry(radius * 1.07, 96, 48), this.mat);
    this.mesh.visible = false;
  }

  /** sun: direction to the sun in the planet's frame; show: 0 (from the ground) .. 0.9 (from space) */
  update(sun: Vector3, show: number) {
    (this.mat.uniforms.uSun.value as Vector3).copy(sun);
    this.mat.uniforms.uShow.value = show;
    this.mesh.visible = show > 0.01;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

const tmp = new Vector3(), toSun = new Vector3(), dir = new Vector3();

/** a soft round glow, drawn once into a canvas (no image files) */
function glowTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.12, 'rgba(255,246,225,0.95)');
  grad.addColorStop(0.3, 'rgba(255,225,170,0.35)');
  grad.addColorStop(1, 'rgba(255,200,140,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export class Sky {
  /** far things: add to the scene, which has the camera at its origin */
  readonly group = new Group();
  /** the home planet's atmosphere rim: add to the planet frame */
  readonly rim = new Group();
  /** the air shell from inside (back faces) and from outside (front faces): two materials, not one whose
   * side flips, as a flip makes three.js build the program again (a 60 to 70 ms stall at the edge of the air) */
  private shellIn: Mesh | null = null;
  private shellOut: Mesh | null = null;
  private dome: ShaderMaterial;
  private stars: PointsMaterial[] = [];
  private sun: Sprite;
  private planets: FarPlanet[] = [];
  private rimMat: ShaderMaterial;
  private haze = new Color();
  /** the home planet's air, or null (then the old dome and rim) */
  readonly air: Air | null;
  /** brightness of the noon sky straight up, to measure 'day' against */
  private noon = 1;
  /** sunlight through the air at noon: the light the sun has in the old model, so noon stays as it was */
  private noonSun: V3 = [1, 1, 1];
  /** the direction to the sun now, and at the start (before the sky turned) */
  private sunDir: Vector3;
  private sunDir0: Vector3;
  /** the sky's turn for day and night (universe/day.ts) */
  private spin = new Quaternion();
  private starPoints: Points[] = [];
  /** the air of another planet, while one is at it (setLocal); the dome's own colours to go back to */
  private local: LocalSky | null = null;
  private horizon0: Color;
  private zenith0: Color;
  readonly light: AirLight = { fog: new Color(), sun: new Color(1, 1, 1), zenith: new Color(), day: 1 };

  constructor(private sys: SystemData, private planet: PlanetData, private frame: OrbitFrame, sunDir: Vector3) {
    const sky = planet.sky;
    this.air = airOf(planet);
    this.sunDir = sunDir.clone().normalize();
    this.sunDir0 = this.sunDir.clone();
    const horizon = new Color(sky.horizon), zenith = new Color(sky.zenith);
    this.horizon0 = horizon.clone();
    this.zenith0 = zenith.clone();
    this.dome = new ShaderMaterial({
      vertexShader: DOME_V, fragmentShader: DOME_F, side: BackSide, depthTest: false, depthWrite: false,
      uniforms: {
        uUp: { value: new Vector3(0, 1, 0) }, uSun: { value: sunDir.clone() }, uAtm: { value: 1 }, uOldSky: { value: this.air ? 0 : 1 },
        uHorizon: { value: horizon }, uZenith: { value: zenith }, uSunGlow: { value: new Color(sys.sun.color) }, ...gradeUniforms,
      },
    });
    const dome = new Mesh(new SphereGeometry(SKY_R, 48, 24), this.dome);
    dome.renderOrder = -100;
    dome.frustumCulled = false;
    this.group.add(dome);

    // stars: many faint, a few bright, in white, pale blue and pale yellow; the same sky every time
    const r = rng(planet.seed + 500);
    for (const [count, size] of [[2600, 1.4], [420, 2.6]] as const) {
      const pos: number[] = [], col: number[] = [];
      for (let i = 0; i < count; i++) {
        // an even direction on the sphere
        const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z);
        pos.push(Math.cos(a) * s * SKY_R * 0.97, Math.sin(a) * s * SKY_R * 0.97, z * SKY_R * 0.97);
        const b = 0.45 + r() * 0.55, t = r();
        const c = t < 0.15 ? [0.75, 0.85, 1] : t < 0.3 ? [1, 0.92, 0.75] : [1, 1, 1];
        col.push(c[0] * b, c[1] * b, c[2] * b);
      }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new Float32BufferAttribute(col, 3));
      // additive: a faint star adds a little light and never darkens the day sky
      const m = new PointsMaterial({ size, sizeAttenuation: false, vertexColors: true, blending: AdditiveBlending, transparent: false, depthTest: false, depthWrite: false, fog: false });
      const p = new Points(g, m);
      p.renderOrder = -90;
      p.frustumCulled = false;
      this.stars.push(m);
      this.starPoints.push(p);
      this.group.add(p);
    }

    // the sun: a bright glow, additive, drawn with the opaque things so the terrain covers it
    const ang = sys.sun.radius / sys.sun.distance;
    this.sun = new Sprite(new SpriteMaterial({ map: glowTexture(), color: sys.sun.color, blending: AdditiveBlending, transparent: false, depthTest: false, depthWrite: false, fog: false }));
    this.sun.scale.setScalar(SKY_R * 0.95 * Math.tan(ang) * 2 * 7);
    this.sun.position.copy(sunDir).normalize().multiplyScalar(SKY_R * 0.95);
    this.sun.renderOrder = -70;
    this.group.add(this.sun);

    for (const b of sys.bodies) {
      if (b.parent !== 'sun') continue;
      const mat = new ShaderMaterial({
        vertexShader: PLANET_V, fragmentShader: PLANET_F, depthTest: false, depthWrite: false,
        uniforms: {
          uColor: { value: new Color(b.color) }, uRim: { value: new Color(b.atmosphere ?? 0) }, uHasRim: { value: b.atmosphere === null ? 0 : 1 },
          uSun: { value: new Vector3() }, uHaze: { value: new Color() }, uVis: { value: 1 }, ...gradeUniforms,
        },
      });
      const mesh = new Mesh(new SphereGeometry(1, 32, 16), mat);
      mesh.frustumCulled = false;
      this.planets.push({ id: b.id, radius: b.radius, mesh, mat, home: false });
      this.group.add(mesh);
    }
    // the home planet too, a disc for when it is far off (seen from Dorn): its blue-green with a pale blue edge
    {
      const mat = new ShaderMaterial({
        vertexShader: PLANET_V, fragmentShader: PLANET_F, depthTest: false, depthWrite: false,
        uniforms: {
          uColor: { value: new Color(0x4f9a8e) }, uRim: { value: new Color(0x7ab8ff) }, uHasRim: { value: 1 },
          uSun: { value: new Vector3() }, uHaze: { value: new Color() }, uVis: { value: 1 }, ...gradeUniforms,
        },
      });
      const mesh = new Mesh(new SphereGeometry(1, 32, 16), mat);
      mesh.frustumCulled = false;
      this.planets.push({ id: planet.id, radius: planet.radius, mesh, mat, home: true });
      this.group.add(mesh);
    }

    if (this.air) {
      const a = this.air;
      this.rimMat = new ShaderMaterial({
        vertexShader: SHELL_V, fragmentShader: SHELL_F, side: BackSide, transparent: true, depthWrite: false,
        blending: CustomBlending, blendSrc: OneFactor, blendDst: SrcAlphaFactor, blendEquation: AddEquation,
        uniforms: { ...scatterUniforms(a), uCam: { value: new Vector3() }, uSun: { value: this.sunDir.clone() }, ...gradeUniforms },
      });
      // the same uniforms object for both, so one update serves both
      const outMat = new ShaderMaterial({
        vertexShader: SHELL_V, fragmentShader: SHELL_F, side: FrontSide, transparent: true, depthWrite: false,
        blending: CustomBlending, blendSrc: OneFactor, blendDst: SrcAlphaFactor, blendEquation: AddEquation,
        uniforms: this.rimMat.uniforms,
      });
      const geo = new SphereGeometry(a.top, 128, 64);
      this.shellIn = new Mesh(geo, this.rimMat);
      this.shellOut = new Mesh(geo, outMat);
      this.shellOut.visible = false;
      for (const m of [this.shellIn, this.shellOut]) {
        m.frustumCulled = false;
        this.rim.add(m);
      }
      // the noon sky straight up, from the ground
      const g: V3 = [0, a.ground + 2, 0];
      const noon = scatter(a, g, [0, 1, 0], [0, 1, 0]);
      this.noon = exposed(a, noon.light)[2];
      this.noonSun = noon.through;
    } else {
      this.rimMat = new ShaderMaterial({
        vertexShader: RIM_V, fragmentShader: RIM_F, side: FrontSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
        uniforms: { uColor: { value: new Color(sky.zenith).lerp(new Color(sky.horizon), 0.4) }, uSun: { value: sunDir.clone() }, uShow: { value: 0 }, ...gradeUniforms },
      });
      // a thin shell that hugs the planet, as seen from space (the real air is far thicker than looks right)
      this.rim.add(new Mesh(new SphereGeometry(planet.radius * 1.07, 96, 48), this.rimMat));
    }
  }

  /** turns the sky for the time of day: sun, far planets and stars (universe/day.ts) */
  setSpin(q: Quaternion) {
    this.spin.copy(q);
    this.setSun(tmp.copy(this.sunDir0).applyQuaternion(q));
    for (const p of this.starPoints) p.quaternion.copy(q);
  }

  /** the stars alone turn by q, on a planet with a day of its own (main.ts): the sun is set by setSun */
  setStarSpin(q: Quaternion) {
    for (const p of this.starPoints) p.quaternion.copy(q);
  }

  /** the direction to the sun as seen from the camera: far from the home planet (at Dorn, say) it is no longer
   *  the home planet's direction (main.ts, after setSpin) */
  setSun(dir: Vector3) {
    this.sunDir.copy(dir).normalize();
    (this.dome.uniforms.uSun.value as Vector3).copy(this.sunDir);
    (this.rimMat.uniforms.uSun.value as Vector3).copy(this.sunDir);
    this.sun.position.copy(this.sunDir).multiplyScalar(SKY_R * 0.95);
  }

  /** the air of another planet while one is at it, or null (main.ts, every frame, before update) */
  setLocal(l: LocalSky | null) {
    this.local = l;
  }

  /** where a far planet is and how it moves (home planet frame, with the day's turn), as drawn in the sky */
  farState(id: string, t: number, pos: Vector3, vel: Vector3): boolean {
    const b = this.sys.bodies.find((x) => x.id === id);
    if (!b || b.parent !== 'sun') return false;
    bodyPosition(b, this.frame, t, pos).applyQuaternion(this.spin);
    bodyVelocity(b, this.frame, t, vel).applyQuaternion(this.spin);
    return true;
  }

  /** cam: camera position in the planet frame; view: where the camera looks; t: game time, s; atm: 1 on the ground .. 0 in space */
  update(cam: Vector3, view: Vector3, t: number, atm: number) {
    const sky = this.planet.sky;
    (this.dome.uniforms.uUp.value as Vector3).copy(cam).normalize();
    this.dome.uniforms.uAtm.value = atm;
    let starVis = Math.min(1, Math.max(0, (1 - atm) * 1.25 - 0.1));
    if (this.air) {
      this.airLight(this.air, cam, view);
      // the stars come out when the sky is dark: in space and at night, not yet at sunset
      starVis = Math.min(1, Math.max(0, (1 - this.light.day) * 1.6 - 0.6));
      (this.rimMat.uniforms.uCam.value as Vector3).copy(cam);
      const inside = cam.length() < this.air.top;
      this.shellIn!.visible = inside;
      this.shellOut!.visible = !inside;
    }

    // the air of another planet (Dorn, Esse, Glas) while one is at it: its colours, its up, its fade
    const du = this.dome.uniforms, lc = this.local;
    (du.uHorizon.value as Color).copy(lc ? lc.horizon : this.horizon0);
    (du.uZenith.value as Color).copy(lc ? lc.zenith : this.zenith0);
    if (lc) {
      (du.uUp.value as Vector3).copy(lc.up);
      du.uAtm.value = lc.atm;
      du.uOldSky.value = 1;
      starVis = lc.stars;
    } else du.uOldSky.value = this.air ? 0 : 1;
    for (const m of this.stars) {
      m.color.setScalar(starVis);
      m.visible = starVis > 0.01;
    }
    // what lies behind a planet in the sky, roughly: so it fades into the day sky
    if (lc) this.haze.copy(lc.horizon).lerp(lc.zenith, 0.6).multiplyScalar(lc.atm);
    else this.haze.set(sky.horizon).lerp(new Color(sky.zenith), 0.6).multiplyScalar(atm);
    // nearer planets are drawn later, over farther ones
    const order: { p: FarPlanet; d: number }[] = [];
    for (const p of this.planets) {
      // (the home planet sits at the origin; the others on their circles, turned with the sky)
      if (p.home) tmp.set(0, 0, 0);
      else bodyPosition(this.sys.bodies.find((b) => b.id === p.id)!, this.frame, t, tmp).applyQuaternion(this.spin);
      toSun.copy(this.frame.sun).applyQuaternion(this.spin).sub(tmp).normalize();
      dir.copy(tmp).sub(cam);
      const d = dir.length();
      dir.divideScalar(d);
      // near enough, the planet is a real body (terrain) and the disc only gets in its way
      p.mesh.visible = d > DISC_FROM;
      const ang = Math.max(MIN_ANG, Math.asin(Math.min(1, p.radius / d)));
      const at = SKY_R * 0.9;
      p.mesh.position.copy(dir).multiplyScalar(at);
      p.mesh.scale.setScalar(at * Math.tan(ang));
      (p.mat.uniforms.uSun.value as Vector3).copy(toSun);
      (p.mat.uniforms.uHaze.value as Color).copy(this.haze);
      p.mat.uniforms.uVis.value = 0.3 + 0.7 * (1 - (lc ? lc.atm : atm));
      order.push({ p, d });
    }
    order.sort((a, b) => b.d - a.d).forEach((o, i) => (o.p.mesh.renderOrder = -80 + i * 0.01));
    // the old rim shows from outside the air
    if (!this.air) this.rimMat.uniforms.uShow.value = Math.min(1, (1 - atm) * 1.5) * 0.9;
  }

  /** the scattering model on the CPU, at the camera: haze towards the horizon where it looks, sun and sky light */
  private airLight(a: Air, cam: Vector3, view: Vector3) {
    const o: V3 = [cam.x, cam.y, cam.z], s: V3 = [this.sunDir.x, this.sunDir.y, this.sunDir.z];
    const up = tmp.copy(cam).normalize();
    // the view direction laid flat, a little over the horizon (straight up or down: any direction across)
    dir.copy(view).addScaledVector(up, -view.dot(up));
    if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0).addScaledVector(up, -up.x);
    dir.normalize().addScaledVector(up, 0.03).normalize();
    const f = exposed(a, scatter(a, o, [dir.x, dir.y, dir.z], s).light);
    this.light.fog.setRGB(f[0], f[1], f[2]);
    const z = exposed(a, scatter(a, o, [up.x, up.y, up.z], s).light);
    this.light.zenith.setRGB(z[0], z[1], z[2]);
    // a sky a quarter as bright as at noon is still day; the stars come out below a tenth
    const b = z[2] / this.noon;
    this.light.day = b <= 0.02 ? 0 : b >= 0.3 ? 1 : ((b - 0.02) / 0.28) ** 0.7;
    // the sun through the air; behind the planet, none. Near the ground what counts is whether the sun is
    // up for the ground (it sets between 3.4° and -0.6°: the light of the ground and of the shadow map agree);
    // high up, whether the camera itself still sees it past the curve of the planet
    const toSun = scatter(a, o, s, s);
    const hit = cam.dot(this.sunDir), r2 = cam.lengthSq() - hit * hit;
    const edge = Math.sqrt(Math.max(0, r2)) - a.ground;
    const camLit = hit >= 0 ? 1 : Math.min(1, Math.max(0, edge / a.height + 1));
    const el = up.dot(this.sunDir), groundLit = Math.min(1, Math.max(0, (el + 0.01) / 0.07));
    const high = Math.min(1, Math.max(0, (cam.length() - a.ground - 200) / 1800));
    const shadow = groundLit * (1 - high) + camLit * high;
    const n = this.noonSun;
    this.light.sun.setRGB(Math.min(1, (toSun.through[0] / n[0]) * shadow), Math.min(1, (toSun.through[1] / n[1]) * shadow), Math.min(1, (toSun.through[2] / n[2]) * shadow));
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) o.geometry.dispose();
    });
    this.rim.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.group.removeFromParent();
    this.rim.removeFromParent();
  }
}
