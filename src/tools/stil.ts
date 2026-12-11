// Style mockup (ROADMAP, phase 3): the real Mira at the crash site, with the ship, the figure, the stele and
// the plants, from a few fixed views and in several looks side by side (src/tools/stile.ts). Nothing here
// changes the game: the toon materials of the scene get a few extra lines of shader, and a colour grade is
// laid over the picture. Draws only when something changes, so the computer stays quiet.
//
//   npm run dev, then /stil.html   (?view=absturz|stele|weite|anflug|kueste|wald  &stil=heute|A|B|C|alle  &licht=tag|abend  &detail=an|aus
//                                    &terrain=main builds the ground on the main thread)
import {
  BackSide, Color, DirectionalLight, Fog, Group, HalfFloatType, HemisphereLight, InstancedMesh, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, type MeshToonMaterial,
  type Object3D, OrthographicCamera, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Vector3,
  Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { MIRA_FINDS } from '../data/finds/mira';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { HOME_SYSTEM } from '../data/system';
import { smooth } from '../gen/noise';
import { Avatar } from '../player/avatar';
import { newWalker } from '../player/walker';
import { lookUniforms } from '../render/look';
import { Sky } from '../render/sky';
import { newShip } from '../ship/flight';
import { ShipModel } from '../ship/model';
import { orbitFrame } from '../universe/orbits';
import { startFacing } from '../world/props';
import { Body } from '../world/world';
import { RASTER, STILE, type Stil } from './stile';
import { classify } from '../render/biome';
import { placeShadow, setupShadow } from '../render/shadow';
import { detailUniforms, setDetailOrigin } from '../render/detail';

const query = new URLSearchParams(location.search);
const WORKERS = query.get('terrain') !== 'main';

// ---------- what can be chosen ----------
const VIEWS = [
  { id: 'absturz', name: 'Absturzstelle', key: '1' },
  { id: 'stele', name: 'Stele', key: '2' },
  { id: 'weite', name: 'Weite', key: '3' },
  { id: 'anflug', name: 'Anflug', key: '4' },
  { id: 'kueste', name: 'Küste', key: '5' },
  { id: 'wald', name: 'Wald', key: '6' },
] as const;
type ViewId = (typeof VIEWS)[number]['id'];
const state = {
  view: (VIEWS.find((v) => v.id === query.get('view'))?.id ?? 'absturz') as ViewId,
  /** 'alle' shows all looks in a grid, otherwise one of them large */
  stil: STILE.some((s) => s.id === query.get('stil')) ? query.get('stil')! : 'alle',
  licht: query.get('licht') === 'abend' ? 'abend' : 'tag',
  /** detail per pixel near the camera (render/detail.ts, in the game since 0.1.16), off to compare */
  detail: query.get('detail') === 'an' ? 'an' : 'aus',
};

// ---------- renderer and scene, as in the game (main.ts) ----------
const stage = document.getElementById('stage')!;
const renderer = new WebGLRenderer({ antialias: false, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
stage.prepend(renderer.domElement);

const scene = new Scene();
scene.background = new Color(0x000000);
const camera = new PerspectiveCamera(60, 1, 0.1, 200000);
scene.add(camera);
const root = new Group();
scene.add(root);
const fog = new Fog(0xffffff, 1, 2);
scene.fog = fog;
const hemi = new HemisphereLight(0xffffff, 0x000000, 1);
scene.add(hemi);
const sun = new DirectionalLight(0xfff1dc, 2.6);
setupShadow(sun);
scene.add(sun, sun.target);
const SUN_COLOR = new Color(0xfff1dc), NIGHT_LIGHT = new Color(0x34406a);

// ---------- the places ----------
const R = MIRA.radius;
const startSite = MIRA_SITES.find((s) => s.kind === 'start')!;
const steleSite = MIRA_SITES.find((s) => s.id === 'stele-1')!;
const unit = (d: { x: number; y: number; z: number }) => new Vector3(d.x, d.y, d.z).normalize();
const startUp = unit(startSite.dir);
const toStele = unit(steleSite.dir).sub(startUp);
toStele.addScaledVector(startUp, -toStele.dot(startUp)).normalize();
const side = new Vector3().crossVectors(toStele, startUp);

const mira = new Body(MIRA, MIRA_SITES, MIRA_FINDS, WORKERS);
root.add(mira.group);
/** a point on the ground (or the sea) in the direction d, plus metres up */
function ground(d: Vector3, up = 0): Vector3 {
  const n = d.clone().normalize();
  return n.multiplyScalar(R + Math.max(mira.ground.height(n), MIRA.seaLevel ?? -1e9) + up);
}
/** a direction moved by metres along two tangent directions */
const along = (d: Vector3, a: Vector3, ma: number, b?: Vector3, mb = 0) => {
  const r = d.clone().addScaledVector(a, ma / R);
  if (b) r.addScaledVector(b, mb / R);
  return r.normalize();
};

// the ship at the crash site and the figure beside it, as at the start of the game
const ship = newShip({ ...mira.walk, colliders: mira.fixedColliders }, startUp, startFacing(startUp));
const shipModel = new ShipModel();
shipModel.update(ship, 0, { canopy: 0, pilot: false });
root.add(shipModel.root);
const walker = newWalker(mira.walk, along(startUp, side, 7, toStele, -14), toStele);
const avatar = new Avatar();
avatar.update(walker, 0, 1 / 60);
root.add(avatar.root);

/** camera position and the point it looks at, in Mira's frame */
/** the shore nearest to the crash site: along 72 directions the first point under the sea */
let shore: { dir: Vector3; out: Vector3 } | null = null;
function nearestShore() {
  if (shore) return shore;
  const sea = MIRA.seaLevel ?? 0;
  let best = Infinity;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const t = toStele.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    for (let s = 20; s < Math.min(best, 4000); s += 5) {
      const d = along(startUp, t, s);
      if (mira.ground.height(d) < sea) {
        best = s;
        shore = { dir: d, out: t.addScaledVector(d, -t.dot(d)).normalize() };
        break;
      }
    }
  }
  return shore!;
}

/** the forest nearest to the crash site (biome.ts): along 72 directions the first flat place of wet forest */
let forest: { dir: Vector3; out: Vector3 } | null = null;
function nearestForest() {
  if (forest) return forest;
  const biome = classify(MIRA);
  let best = Infinity;
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const t = toStele.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    for (let s = 60; s < Math.min(best, 4000); s += 10) {
      const d = along(startUp, t, s);
      if (biome(d, mira.ground.height(d), 0.05) === 'wald' && biome(along(startUp, t, s + 40), mira.ground.height(along(startUp, t, s + 40)), 0.05) === 'wald') {
        best = s;
        forest = { dir: d, out: t.addScaledVector(d, -t.dot(d)).normalize() };
        break;
      }
    }
  }
  return forest!;
}

function viewOf(id: ViewId): { eye: Vector3; at: Vector3 } {
  const steleDir = unit(steleSite.dir);
  switch (id) {
    case 'absturz': {
      // behind the figure, a little above: the ship ahead on the left, the stele on its hill
      const p = walker.pos.clone();
      const up = p.clone().normalize();
      const eye = ground(along(up, toStele, -4.5, side, 1.4), 1.9);
      return { eye, at: p.clone().addScaledVector(toStele, 26).addScaledVector(side, -3).addScaledVector(up, -0.5) };
    }
    case 'stele': {
      // on the slope below the stele, coming from the crash site
      const back = startUp.clone().sub(steleDir);
      back.addScaledVector(steleDir, -back.dot(steleDir)).normalize();
      const across = new Vector3().crossVectors(back, steleDir);
      const eye = ground(along(steleDir, back, 12, across, 5), 2.2);
      return { eye, at: ground(steleDir, 3.4).addScaledVector(back, -6) };
    }
    case 'weite': {
      // over the crash site, looking past the stele's hill to the mountains and along the coast
      const eye = ground(along(startUp, toStele, -120, side, -40), 85);
      return { eye, at: ground(along(startUp, toStele, 700, side, 250), 0) };
    }
    case 'kueste': {
      // on the beach of the nearest shore, looking out over the shallows and along the coast
      const { dir, out } = nearestShore();
      const along2 = new Vector3().crossVectors(dir, out);
      const eye = ground(along(dir, out, -14, along2, -4), 1.8);
      return { eye, at: ground(along(dir, out, 40, along2, 14), -2) };
    }
    case 'wald': {
      // at the edge of the nearest wet forest, looking in
      const { dir, out } = nearestForest();
      const eye = ground(along(dir, out, -6), 1.9);
      return { eye, at: ground(along(dir, out, 40), 1.5) };
    }
    case 'anflug': {
      // coming in from high up: the curve of the planet, the air at its edge
      const eye = along(startUp, toStele, -2600, side, 900).multiplyScalar(R + 2400);
      return { eye, at: ground(along(startUp, toStele, 300), 0) };
    }
  }
}

// ---------- sun, sky ----------
let sunDir = new Vector3();
let sky: Sky | null = null;
function setLight(licht: string) {
  sunDir = licht === 'abend'
    // low in the west, against the light when looking from the crash site to the stele
    ? startUp.clone().multiplyScalar(0.1).addScaledVector(toStele, 0.8).addScaledVector(side, -0.6).normalize()
    // as in the game: afternoon, from the side of the stele
    : startUp.clone().multiplyScalar(0.75).addScaledVector(toStele, 0.45).addScaledVector(side, -0.5).normalize();
  sky?.dispose();
  sky = new Sky(HOME_SYSTEM, MIRA, orbitFrame(HOME_SYSTEM, sunDir, side), sunDir);
  scene.add(sky.group);
  root.add(sky.rim);
}

// ---------- the looks in the toon materials ----------
// Light steps, rim light and the main colour grade are the game's own (render/look.ts): the page only sets
// their shared uniforms. It adds the contour lines of look B to the ground.
const T = {
  uCentreView: { value: new Vector3() },
  uSeaR: { value: R + (MIRA.seaLevel ?? 0) },
  uContour: { value: new Vector4() },
  uContourColor: { value: new Color() },
};
/** contour lines from the height over the sea: thin every step, stronger every fifth; they fade with
 * distance and where they would crowd */
const CONTOUR_HEAD = `
uniform vec3 uCentreView;
uniform float uSeaR;
uniform vec4 uContour;
uniform vec3 uContourColor;
`;
const CONTOUR = `
if ( uContour.y > 0.0 ) {
  float hv = ( length( -vViewPosition - uCentreView ) - uSeaR ) / uContour.x;
  float fw = max( fwidth( hv ), 1e-4 );
  float major = 1.0 - step( 0.5, abs( mod( floor( hv + 0.5 ), 5.0 ) ) );
  float px = abs( fract( hv - 0.5 ) - 0.5 ) / fw;
  float ln = 1.0 - smoothstep( 0.5 + major * 0.7, 1.3 + major * 0.9, px );
  float fade = ( 1.0 - smoothstep( uContour.w * 0.4, uContour.w, length( vViewPosition ) ) ) * ( 1.0 - smoothstep( 0.2, 0.45, fw ) );
  outgoingLight = mix( outgoingLight, uContourColor, ln * fade * uContour.y * ( 0.55 + 0.45 * major ) );
}
`;

const patched = new WeakSet<object>();
/** the ground's material: contour lines after the game's own additions */
function patchGround(mat: MeshToonMaterial) {
  if (patched.has(mat)) return;
  patched.add(mat);
  const prev = mat.onBeforeCompile.bind(mat);
  const prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, T);
    sh.fragmentShader = CONTOUR_HEAD + sh.fragmentShader.replace('#include <opaque_fragment>', CONTOUR + '#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => prevKey + '|stil-boden';
  mat.needsUpdate = true;
}

// ---------- ink around near objects: each toon mesh a second time, a little larger, inside out ----------
const OUTLINE = { uOutline: { value: new Vector3() } };
const outlineMat = new MeshBasicMaterial({ color: 0x000000, side: BackSide });
outlineMat.onBeforeCompile = (sh) => {
  sh.uniforms.uOutline = OUTLINE.uOutline;
  sh.vertexShader = 'uniform vec3 uOutline;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  {
    vec4 oc = vec4( position, 1.0 );
    #ifdef USE_INSTANCING
    oc = instanceMatrix * oc;
    #endif
    float od = length( ( modelViewMatrix * oc ).xyz );
    transformed += normalize( normal ) * min( uOutline.x + od * uOutline.y, uOutline.z );
  }`);
};
const hulls: Mesh[] = [];
const isToon = (m: unknown): m is MeshToonMaterial => !!(m as MeshToonMaterial)?.isMeshToonMaterial;

/** the terrain chunks come and go: patch their material and the rest once everything is built */
function prepare() {
  const terrainGroup = mira.terrain.group;
  terrainGroup.traverse((o) => {
    const m = (o as Mesh).material;
    if (isToon(m)) patchGround(m);
  });
  const add: [Mesh, Mesh][] = [];
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || mesh.userData.hull || mesh.userData.hasHull) return;
    for (let a: Object3D | null = o; a; a = a.parent) if (a === terrainGroup) return;
    const m = mesh.material;
    if (!isToon(m)) return;
    // the sea is a sphere round the whole planet: no ink round it
    if (m.transparent) return;
    let hull: Mesh;
    if ((mesh as InstancedMesh).isInstancedMesh) {
      const im = mesh as InstancedMesh;
      const h = new InstancedMesh(im.geometry, outlineMat, im.instanceMatrix.count);
      h.instanceMatrix = im.instanceMatrix;
      h.count = im.count;
      h.frustumCulled = false;
      hull = h;
    } else hull = new Mesh(mesh.geometry, outlineMat);
    hull.userData.hull = true;
    hull.castShadow = false;
    hull.receiveShadow = false;
    mesh.userData.hasHull = true;
    add.push([mesh, hull]);
  });
  for (const [mesh, hull] of add) {
    mesh.add(hull);
    hulls.push(hull);
  }
}

// ---------- drawing ----------
/** the picture of one look; marked as an XR target so three.js writes it exactly as it would to the screen
 * (sRGB, fog and blending as in the game), and the grade reads the same numbers the screen would show */
// half float: the same storage for the multisampled buffer and the texture, and no sRGB step in the hardware
const target = new WebGLRenderTarget(1, 1, { samples: 4, type: HalfFloatType });
target.texture.colorSpace = SRGBColorSpace;
(target as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;

const grade = new ShaderMaterial({
  depthTest: false, depthWrite: false,
  uniforms: {
    tPic: { value: target.texture }, uLift: { value: new Color() }, uLiftAmt: { value: 0 },
    uGrain: { value: 0 }, uVig: { value: 0 }, uPost: { value: 0 }, uAspect: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy * 2.0, 0.0, 1.0 ); }`,
  fragmentShader: `
    uniform sampler2D tPic; uniform float uLiftAmt, uGrain, uVig, uPost, uAspect; uniform vec3 uLift;
    varying vec2 vUv;
    void main() {
      // saturation, contrast and gain are already in the materials (render/look.ts)
      vec3 c = texture2D( tPic, vUv ).rgb;
      float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
      c = mix( c, uLift, uLiftAmt * ( 1.0 - clamp( l, 0.0, 1.0 ) ) );
      if ( uPost > 0.0 ) {
        // the brightness in flat bands, the hue kept
        float pl = max( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-3 );
        float pb = pl * uPost, pf = fract( pb );
        c *= ( ( floor( pb ) + smoothstep( 0.35, 0.65, pf ) ) / uPost ) / pl;
      }
      if ( uGrain > 0.0 ) c += ( fract( sin( dot( gl_FragCoord.xy, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ) - 0.5 ) * uGrain;
      vec2 q = ( vUv - 0.5 ) * vec2( uAspect, 1.0 );
      c *= 1.0 - uVig * smoothstep( 0.35, 1.1, length( q ) );
      gl_FragColor = vec4( clamp( c, 0.0, 1.0 ), 1.0 );
    }`,
});
// Color.set() turns a hex colour into linear light; the grade works on screen values, so it takes them as they are
const raw = (hex: number, c: Color) => c.setRGB(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, LinearSRGBColorSpace);
const quadScene = new Scene();
const quad = new Mesh(new PlaneGeometry(1, 1), grade);
quad.frustumCulled = false;
quadScene.add(quad);
const quadCam = new OrthographicCamera();

const eye = new Vector3(), at = new Vector3(), up = new Vector3();
let atm = 1;
/** height of the camera over the sea and over the ground, m */
let alt = 0, overGround = 0;

/** sets lights, fog and materials for one look */
function apply(s: Stil) {
  const L = s.light, g = s.grade;
  lookUniforms.uRamp.value.set(L.steps, L.soft, L.floor);
  lookUniforms.uRim.value = L.rim;
  lookUniforms.uRimColor.value.set(L.rimColor);
  lookUniforms.uGrade.value.set(g.saturation, g.contrast, 0);
  raw(g.gain, lookUniforms.uGain.value);
  // the look's own fog belongs to the ground: above 1.5 km over it the fog of the sky (as sky.haze in the game)
  const p = MIRA, thin = Math.max(atm, 0.001) ** 2, high = smooth(100, 1500, overGround);
  fog.near = (p.sky.fogNear * (s.fog.near + (1 - s.fog.near) * high)) / thin;
  fog.far = (p.sky.fogFar * (s.fog.far + (1 - s.fog.far) * high)) / thin;
  const light = sky!.light;
  fog.color.copy(light.fog).lerp(new Color(s.fog.tint), s.fog.tintAmount * (1 - high));
  sun.intensity = L.sun;
  sun.color.copy(SUN_COLOR).multiply(light.sun);
  hemi.color.set(L.sky).lerp(NIGHT_LIGHT, 1 - light.day);
  hemi.groundColor.set(L.ground);
  hemi.intensity = L.ambient * (0.3 + 0.7 * atm * light.day);
  const c = s.contour;
  T.uContour.value.set(c?.step ?? 1, c ? c.strength : 0, 0, c?.fade ?? 1);
  T.uContourColor.value.set(c?.color ?? 0);
  for (const h of hulls) h.visible = !!s.outline;
  if (s.outline) {
    outlineMat.color.set(s.outline.color);
    OUTLINE.uOutline.value.set(s.outline.width, s.outline.width * 0.045, 0.3);
  }
  const gu = grade.uniforms;
  raw(g.lift, gu.uLift.value);
  gu.uLiftAmt.value = g.liftAmount;
  gu.uGrain.value = g.grain;
  gu.uVig.value = g.vignette;
  gu.uPost.value = g.posterize;
}

/** camera, sky and the things that follow it, for the view now */
function placeCamera() {
  const v = viewOf(state.view);
  eye.copy(v.eye);
  at.copy(v.at);
  up.copy(eye).normalize();
  root.position.copy(eye).negate();
  camera.up.copy(up);
  camera.position.set(0, 0, 0);
  camera.lookAt(at.clone().sub(eye));
  camera.updateMatrixWorld();
  alt = eye.length() - R - (MIRA.seaLevel ?? 0);
  overGround = eye.length() - R - Math.max(mira.ground.height(up), MIRA.seaLevel ?? -Infinity);
  atm = 1 - smooth(MIRA.sky.fadeStart, MIRA.sky.top, alt);
  sky!.update(eye, at.clone().sub(eye).normalize(), 0, atm);
  // the planet's centre in view space, for the contour lines
  T.uCentreView.value.copy(eye).negate().applyMatrix4(camera.matrixWorldInverse);
  setDetailOrigin(eye);
  mira.placeWater();
  detailUniforms.uDetail.value.x = state.detail === 'an' ? 1 : 0;
  const ground = up.clone().multiplyScalar(R + Math.max(mira.ground.height(up), MIRA.seaLevel ?? -Infinity));
  placeShadow(sun, sunDir, eye, ground, up, at.clone().sub(eye).normalize());
  // the hulls of plants and rocks follow the instances, whose number changes as the camera moves
  for (const h of hulls) {
    const im = h.parent as InstancedMesh;
    if ((h as InstancedMesh).isInstancedMesh) (h as InstancedMesh).count = im.count;
  }
}

const captions = document.getElementById('captions')!;
function panels(): { s: Stil; x: number; y: number; w: number; h: number }[] {
  const W = stage.clientWidth, H = stage.clientHeight;
  if (state.stil !== 'alle') return [{ s: STILE.find((s) => s.id === state.stil)!, x: 0, y: 0, w: W, h: H }];
  const w = Math.floor(W / 2), h = Math.floor(H / 2);
  // top left, top right, bottom left, bottom right (y from the top)
  return RASTER.map((id, i) => ({ s: STILE.find((s) => s.id === id)!, x: (i % 2) * w, y: Math.floor(i / 2) * h, w, h }));
}

function draw() {
  const W = stage.clientWidth, H = stage.clientHeight;
  renderer.setSize(W, H);
  placeCamera();
  const list = panels();
  const pr = renderer.getPixelRatio();
  target.setSize(Math.round(list[0].w * pr), Math.round(list[0].h * pr));
  camera.aspect = list[0].w / list[0].h;
  camera.updateProjectionMatrix();
  grade.uniforms.uAspect.value = camera.aspect;
  renderer.setScissorTest(true);
  captions.innerHTML = '';
  for (const p of list) {
    apply(p.s);
    renderer.setRenderTarget(target);
    renderer.setViewport(0, 0, p.w, p.h);
    renderer.setScissor(0, 0, p.w, p.h);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setViewport(p.x, H - p.y - p.h, p.w, p.h);
    renderer.setScissor(p.x, H - p.y - p.h, p.w, p.h);
    renderer.render(quadScene, quadCam);
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.style.cssText = `left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px`;
    cap.innerHTML = `<div class="box"><b>${p.s.name}</b><span>${p.s.idee}</span><i>${p.s.kosten}</i></div>`;
    captions.append(cap);
  }
  renderer.setScissorTest(false);
}

// ---------- building and the bar ----------
const status = document.getElementById('status')!;
let busy: Promise<void> | null = null;
let again = false;
/** builds the ground for the view (in workers), then draws once; later calls while building wait for it */
async function show() {
  if (busy) {
    again = true;
    return busy;
  }
  busy = (async () => {
    do {
      again = false;
      status.textContent = 'baut …';
      document.body.dataset.ready = '';
      const v = viewOf(state.view);
      await mira.prebuild(v.eye);
      mira.finds.update(0);
      prepare();
      draw();
      // a second picture once the new programs are ready (the first draw built them)
      await new Promise((r) => requestAnimationFrame(r));
      draw();
    } while (again);
    status.textContent = '';
    document.body.dataset.ready = '1';
    updateBar();
  })();
  await busy;
  busy = null;
}

function updateBar() {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-view]')) b.classList.toggle('on', b.dataset.view === state.view);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-stil]')) b.classList.toggle('on', b.dataset.stil === state.stil);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-licht]')) b.classList.toggle('on', b.dataset.licht === state.licht);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-detail]')) b.classList.toggle('on', b.dataset.detail === state.detail);
  const q = new URLSearchParams(location.search);
  q.set('view', state.view);
  q.set('stil', state.stil);
  q.set('licht', state.licht);
  q.set('detail', state.detail);
  history.replaceState(null, '', '?' + q.toString());
}

function buildBar() {
  const bar = (id: string, items: { attr: string; value: string; label: string; key: string }[]) => {
    const el = document.getElementById(id)!;
    for (const it of items) {
      const b = document.createElement('button');
      b.dataset[it.attr] = it.value;
      b.innerHTML = `${it.label}<kbd>${it.key}</kbd>`;
      b.onclick = () => choose(it.attr, it.value);
      el.append(b);
    }
  };
  bar('views', VIEWS.map((v) => ({ attr: 'view', value: v.id, label: v.name, key: v.key })));
  bar('stile', [
    { attr: 'stil', value: 'alle', label: 'Alle', key: 'G' },
    ...STILE.map((s) => ({ attr: 'stil', value: s.id, label: s.id === 'heute' ? 'Bis 0.1.12' : s.id, key: s.id === 'heute' ? '0' : s.id })),
  ]);
  bar('licht', [
    { attr: 'licht', value: 'tag', label: 'Nachmittag', key: 'L' },
    { attr: 'licht', value: 'abend', label: 'Abend', key: 'L' },
  ]);
  bar('detail', [
    { attr: 'detail', value: 'aus', label: 'Nahdetail aus', key: 'N' },
    { attr: 'detail', value: 'an', label: 'an', key: 'N' },
  ]);
}

function choose(attr: string, value: string) {
  if (attr === 'view') state.view = value as ViewId;
  if (attr === 'stil') state.stil = value;
  if (attr === 'licht' && value !== state.licht) {
    state.licht = value;
    setLight(value);
  }
  if (attr === 'detail') state.detail = value;
  void show();
}

addEventListener('keydown', (e) => {
  const v = VIEWS.find((x) => x.key === e.key);
  if (v) choose('view', v.id);
  else if (e.key === 'g' || e.key === 'G') choose('stil', 'alle');
  else if (e.key === '0') choose('stil', 'heute');
  else if (STILE.some((s) => s.id === e.key.toUpperCase())) choose('stil', e.key.toUpperCase());
  else if (e.key === 'l' || e.key === 'L') choose('licht', state.licht === 'tag' ? 'abend' : 'tag');
  else if (e.key === 'n' || e.key === 'N') choose('detail', state.detail === 'an' ? 'aus' : 'an');
});
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => void show(), 150);
});

/** for the screenshot script: whether the picture stands */
(window as unknown as { stil: unknown }).stil = { show, state, choose };

buildBar();
setLight(state.licht);
void show();
