// The sky as seen from the home planet: a dome from horizon colour to zenith colour with a glow round
// the sun, the stars, the sun itself and the far planets as small lit discs. With height the atmosphere
// fades (atm 1 on the ground, 0 above the planet's sky.top): the dome turns black, the stars come out,
// the planets get brighter. From outside, a thin glowing rim shows the home planet's atmosphere.
// Everything far sits on a sphere of SKY_R round the camera (the camera is the origin), is drawn first,
// without depth, and the terrain simply covers it. Near bodies such as Pip are real bodies with terrain (world/world.ts).
// Own GLSL shaders (WebGL until v1.0, OPEN_QUESTIONS); the planets' far look is a stand-in until phase 2.
import {
  AdditiveBlending, BackSide, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, FrontSide, Group, Mesh,
  Points, PointsMaterial, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3,
} from 'three';
import type { PlanetData, SystemData } from '../data/types';
import { rng } from '../gen/noise';
import { bodyPosition, type OrbitFrame } from '../universe/orbits';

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
uniform float uAtm;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float e = dot(d, uUp);
  vec3 sky = mix(uHorizon, uZenith, smoothstep(0.0, 0.6, e));
  sky = mix(sky, uHorizon * 0.8, smoothstep(0.0, -0.25, e));
  float s = max(dot(d, uSun), 0.0);
  sky += uSunGlow * (pow(s, 80.0) * 0.45 + pow(s, 10.0) * 0.12);
  // in space the glow round the sun stays a little: light scattered in the eye, not in the air
  vec3 space = uSunGlow * pow(s, 400.0) * 0.6;
  gl_FragColor = vec4(mix(space, sky, uAtm), 1.0);
  #include <colorspace_fragment>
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
}`;

// the home planet's atmosphere from outside: a glowing rim, lit on the day side; with logarithmic depth
// like the rest of the scene, so the terrain in front of it hides it
const RIM_V = `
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
const RIM_F = `
#include <logdepthbuf_pars_fragment>
uniform vec3 uColor, uSun;
uniform float uShow;
varying vec3 vN, vW;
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
}`;

interface FarPlanet {
  id: string;
  radius: number;
  mesh: Mesh;
  mat: ShaderMaterial;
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
  readonly rim: Mesh;
  private dome: ShaderMaterial;
  private stars: PointsMaterial[] = [];
  private sun: Sprite;
  private planets: FarPlanet[] = [];
  private rimMat: ShaderMaterial;
  private haze = new Color();

  constructor(private sys: SystemData, private planet: PlanetData, private frame: OrbitFrame, sunDir: Vector3) {
    const sky = planet.sky;
    const horizon = new Color(sky.horizon), zenith = new Color(sky.zenith);
    this.dome = new ShaderMaterial({
      vertexShader: DOME_V, fragmentShader: DOME_F, side: BackSide, depthTest: false, depthWrite: false,
      uniforms: {
        uUp: { value: new Vector3(0, 1, 0) }, uSun: { value: sunDir.clone() }, uAtm: { value: 1 },
        uHorizon: { value: horizon }, uZenith: { value: zenith }, uSunGlow: { value: new Color(sys.sun.color) },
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
          uSun: { value: new Vector3() }, uHaze: { value: new Color() }, uVis: { value: 1 },
        },
      });
      const mesh = new Mesh(new SphereGeometry(1, 32, 16), mat);
      mesh.frustumCulled = false;
      this.planets.push({ id: b.id, radius: b.radius, mesh, mat });
      this.group.add(mesh);
    }

    this.rimMat = new ShaderMaterial({
      vertexShader: RIM_V, fragmentShader: RIM_F, side: FrontSide, transparent: true, blending: AdditiveBlending, depthWrite: false,
      uniforms: { uColor: { value: new Color(sky.zenith).lerp(new Color(sky.horizon), 0.4) }, uSun: { value: sunDir.clone() }, uShow: { value: 0 } },
    });
    // a thin shell that hugs the planet, as seen from space (the real air is far thicker than looks right)
    this.rim = new Mesh(new SphereGeometry(planet.radius * 1.07, 96, 48), this.rimMat);
  }

  /** cam: camera position in the planet frame; t: game time, s; atm: 1 on the ground .. 0 in space */
  update(cam: Vector3, t: number, atm: number) {
    const sky = this.planet.sky;
    (this.dome.uniforms.uUp.value as Vector3).copy(cam).normalize();
    this.dome.uniforms.uAtm.value = atm;
    const starVis = Math.min(1, Math.max(0, (1 - atm) * 1.25 - 0.1));
    for (const m of this.stars) {
      m.color.setScalar(starVis);
      m.visible = starVis > 0.01;
    }
    // what lies behind a planet in the sky, roughly: so it fades into the day sky
    this.haze.set(sky.horizon).lerp(new Color(sky.zenith), 0.6).multiplyScalar(atm);
    // nearer planets are drawn later, over farther ones
    const order: { p: FarPlanet; d: number }[] = [];
    for (const p of this.planets) {
      const body = this.sys.bodies.find((b) => b.id === p.id)!;
      bodyPosition(body, this.frame, t, tmp);
      toSun.copy(this.frame.sun).sub(tmp).normalize();
      dir.copy(tmp).sub(cam);
      const d = dir.length();
      dir.divideScalar(d);
      const ang = Math.max(MIN_ANG, Math.asin(Math.min(1, p.radius / d)));
      const at = SKY_R * 0.9;
      p.mesh.position.copy(dir).multiplyScalar(at);
      p.mesh.scale.setScalar(at * Math.tan(ang));
      (p.mat.uniforms.uSun.value as Vector3).copy(toSun);
      (p.mat.uniforms.uHaze.value as Color).copy(this.haze);
      p.mat.uniforms.uVis.value = 0.3 + 0.7 * (1 - atm);
      order.push({ p, d });
    }
    order.sort((a, b) => b.d - a.d).forEach((o, i) => (o.p.mesh.renderOrder = -80 + i * 0.01));
    // the rim shows from outside the air
    this.rimMat.uniforms.uShow.value = Math.min(1, (1 - atm) * 1.5) * 0.9;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh || o instanceof Points) o.geometry.dispose();
    });
    this.rim.geometry.dispose();
    this.group.removeFromParent();
    this.rim.removeFromParent();
  }
}
