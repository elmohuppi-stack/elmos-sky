// Planetenwerkstatt (ROADMAP, phase 3; after Oliversum's src/tools/werkstatt.ts): one body alone, from fixed
// views, with its terrain values and palette as sliders, false colours for height and steepness, and
// figures over the whole planet. A developer tool (dev server only, not in the build). Everything can be
// set in the address, so scripts/werkstatt.mjs can take pictures; ?sheet shows all views at once.
//
//   /werkstatt.html?body=mira&view=hoch&layer=slope&p.peaks=300&c.grass=7fcf53&sheet
//
// Heights changed here are only tried out: taken into src/data/planets/, they change the golden tests and
// need a higher GENERATOR_VERSION (CLAUDE.md). The palette does not move anything.
import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, type MeshToonMaterial, PCFShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3,
  WebGLRenderer, type Mesh,
} from 'three';
import { MIRA_FINDS } from '../data/finds/mira';
import { MIRA } from '../data/planets/mira';
import { PIP } from '../data/planets/pip';
import { DORN } from '../data/planets/dorn';
import { ESSE } from '../data/planets/esse';
import { GLAS } from '../data/planets/glas';
import { MIRA_SITES } from '../data/sites/mira';
import { HOME_SYSTEM } from '../data/system';
import type { Palette, PlanetData, TerrainParams } from '../data/types';
import { makeGround } from '../gen/height';
import { smooth } from '../gen/noise';
import { BIOME_NAME, type BiomeId, classify } from '../render/biome';
import { detailUniforms, setDetailOrigin } from '../render/detail';
import { LOOK } from '../render/look';
import { placeShadow, setupShadow } from '../render/shadow';
import { Sky } from '../render/sky';
import { orbitFrame } from '../universe/orbits';
import { Body } from '../world/world';

const BODIES: Record<string, { planet: PlanetData; sites: typeof MIRA_SITES; finds: typeof MIRA_FINDS; anchor: Vector3 }> = {
  mira: { planet: MIRA, sites: MIRA_SITES, finds: MIRA_FINDS, anchor: new Vector3(MIRA_SITES[0].dir.x, MIRA_SITES[0].dir.y, MIRA_SITES[0].dir.z) },
  pip: { planet: PIP, sites: [], finds: [], anchor: new Vector3(0.3, 0.8, 0.5) },
  dorn: { planet: DORN, sites: [], finds: [], anchor: new Vector3(0.3, 0.8, 0.5) },
  esse: { planet: ESSE, sites: [], finds: [], anchor: new Vector3(0.3, 0.8, 0.5) },
  glas: { planet: GLAS, sites: [], finds: [], anchor: new Vector3(0.3, 0.8, 0.5) },
};
const VIEWS = [
  { id: 'weit', name: 'weit weg' },
  { id: 'umlauf', name: 'Umlaufbahn' },
  { id: 'hoch', name: 'hoch' },
  { id: 'tief', name: 'Tiefflug' },
  { id: 'boden', name: 'Boden' },
] as const;
type ViewId = (typeof VIEWS)[number]['id'];
const LAYERS = [
  { id: 'color', name: 'Farbe' },
  { id: 'height', name: 'Höhe' },
  { id: 'slope', name: 'Steilheit' },
] as const;
type LayerId = (typeof LAYERS)[number]['id'];

/** slider ranges for the terrain values: min, max, step */
const RANGES: Record<Exclude<keyof TerrainParams, 'craters' | 'seabed'>, [number, number, number]> = {
  landBias: [-0.6, 1, 0.01], continent: [0, 600, 5], chainBase: [0, 400, 5], peaks: [0, 600, 5], hills: [0, 60, 1], detail: [0, 3, 0.05],
  terraceStep: [2, 40, 1], terraces: [0, 1, 0.05], ribs: [0, 50, 1], gully: [0, 30, 0.5],
};
const PALETTE_KEYS = ['seaFloor', 'beach', 'grass', 'meadow', 'dryGrass', 'dirt', 'rock', 'snow'] as const;

// ---------- state from the address ----------
const q = new URLSearchParams(location.search);
const state = {
  body: q.get('body') && BODIES[q.get('body')!] ? q.get('body')! : 'mira',
  view: (VIEWS.find((v) => v.id === q.get('view'))?.id ?? 'hoch') as ViewId,
  layer: (LAYERS.find((l) => l.id === q.get('layer'))?.id ?? 'color') as LayerId,
  sheet: q.has('sheet'),
};
/** the body's data as changed by the sliders (a copy; the data files stay as they are) */
let planet = edited(state.body, q);

function edited(id: string, from?: URLSearchParams): PlanetData {
  const base = BODIES[id].planet;
  const p: PlanetData = { ...base, terrain: { ...base.terrain }, palette: { ...base.palette }, sky: { ...base.sky } };
  if (!from) return p;
  for (const [key, v] of from) {
    if (key.startsWith('p.') && key.slice(2) in RANGES) (p.terrain as unknown as Record<string, number>)[key.slice(2)] = Number(v);
    if (key.startsWith('c.') && (PALETTE_KEYS as readonly string[]).includes(key.slice(2))) (p.palette as unknown as Record<string, number>)[key.slice(2)] = parseInt(v, 16);
    if (key === 'snowLine') p.palette.snowLine = Number(v);
  }
  return p;
}

// ---------- renderer and scene, lit like the game ----------
const stage = document.getElementById('stage')!;
// several views are drawn into one canvas one after another, with the ground built in between
const renderer = new WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, preserveDrawingBuffer: true });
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
const hemi = new HemisphereLight(0x5c9de0, 0x6b5a45, LOOK.ambient);
scene.add(hemi);
const sun = new DirectionalLight(0xfff1dc, LOOK.sun);
setupShadow(sun);
scene.add(sun, sun.target);
const SUN_COLOR = new Color(0xfff1dc), NIGHT_LIGHT = new Color(0x34406a);

// ---------- false colours in the ground's shader ----------
const L = {
  uLayer: { value: 0 },
  uCentreView: { value: new Vector3() },
  uBaseR: { value: 1 },
  /** lowest and highest height of the colour ramp, m over the sea (or the base radius) */
  uRange: { value: new Vector3(-60, 500, 25) },
};
const LAYER_HEAD = `
uniform float uLayer;
uniform vec3 uCentreView;
uniform float uBaseR;
uniform vec3 uRange;
vec3 lin( vec3 c ) { return pow( c, vec3( 2.2 ) ); }
`;
// height: blue under the sea, then green, yellow, brown, white, with a band every uRange.z metres;
// slope (1 - cos of the angle, as in the palette): green can be landed on (up to 20°), yellow-green flat,
// yellow earth, orange rock that can still be walked on, red too steep to walk (over 45°)
const LAYER_BODY = `
if ( uLayer > 0.5 ) {
  vec3 wp = -vViewPosition - uCentreView;
  vec3 upv = normalize( wp );
  float h = length( wp ) - uBaseR;
  vec3 fc;
  if ( uLayer < 1.5 ) {
    if ( h < 0.0 ) fc = mix( vec3( 0.05, 0.12, 0.35 ), vec3( 0.35, 0.7, 0.95 ), clamp( 1.0 - h / uRange.x, 0.0, 1.0 ) );
    else {
      float t = clamp( h / uRange.y, 0.0, 1.0 );
      fc = t < 0.25 ? mix( vec3( 0.2, 0.6, 0.25 ), vec3( 0.65, 0.8, 0.3 ), t / 0.25 )
        : t < 0.5 ? mix( vec3( 0.65, 0.8, 0.3 ), vec3( 0.95, 0.8, 0.35 ), ( t - 0.25 ) / 0.25 )
        : t < 0.8 ? mix( vec3( 0.95, 0.8, 0.35 ), vec3( 0.6, 0.4, 0.25 ), ( t - 0.5 ) / 0.3 )
        : mix( vec3( 0.6, 0.4, 0.25 ), vec3( 1.0 ), ( t - 0.8 ) / 0.2 );
    }
    fc *= 0.92 + 0.08 * step( 0.5, fract( h / uRange.z ) );
  } else {
    vec3 gn = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) );
    float s = 1.0 - abs( dot( gn, upv ) );
    fc = s < 0.0603 ? vec3( 0.25, 0.7, 0.3 ) : s < 0.1 ? vec3( 0.7, 0.85, 0.35 ) : s < 0.2 ? vec3( 0.98, 0.85, 0.3 )
      : s < 0.293 ? vec3( 0.95, 0.55, 0.2 ) : vec3( 0.85, 0.2, 0.2 );
  }
  diffuseColor.rgb = lin( fc );
}
`;
const patched = new WeakSet<object>();
function patchGround(mat: MeshToonMaterial) {
  if (patched.has(mat)) return;
  patched.add(mat);
  const prev = mat.onBeforeCompile.bind(mat);
  const prevKey = mat.customProgramCacheKey();
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, L);
    sh.fragmentShader = LAYER_HEAD + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + LAYER_BODY);
  };
  mat.customProgramCacheKey = () => prevKey + '|werkstatt';
  mat.needsUpdate = true;
}

// ---------- the body ----------
let body: Body | null = null;
let sky: Sky | null = null;
let sunDir = new Vector3();
let skyFor = '';
const k = () => planet.radius / planet.refRadius;
const anchor = () => BODIES[state.body].anchor.clone().normalize();
/** a tangent direction at the anchor (towards the stele on Mira) and the one across it */
function tangents() {
  const up = anchor();
  const t = new Vector3(0, 1, 0).cross(up).normalize();
  return { up, t, s: new Vector3().crossVectors(t, up) };
}

function makeBody() {
  body?.dispose();
  const b = BODIES[state.body];
  body = new Body(planet, b.sites, b.finds, true);
  root.add(body.group);
  if (skyFor !== state.body) {
    skyFor = state.body;
    const { up, t, s } = tangents();
    sunDir = up.clone().multiplyScalar(0.75).addScaledVector(t, 0.45).addScaledVector(s, -0.5).normalize();
    sky?.dispose();
    sky = new Sky(HOME_SYSTEM, planet, orbitFrame(HOME_SYSTEM, sunDir, s), sunDir);
    scene.add(sky.group);
    root.add(sky.rim);
  }
  const sea = planet.seaLevel ?? 0;
  L.uBaseR.value = planet.radius + sea;
  const top = planet.airless ? 30 * k() : (planet.terrain.continent + planet.terrain.peaks) * k();
  L.uRange.value.set(planet.airless ? -10 : -80 * k(), top, planet.airless ? 2 : 25);
  stats();
}

const groundAt = (d: Vector3, over = 0) => {
  const n = d.clone().normalize();
  return n.multiplyScalar(planet.radius + Math.max(body!.ground.height(n), planet.seaLevel ?? -Infinity) + over);
};

/** camera and the point it looks at, in the body's frame */
function viewOf(id: ViewId): { eye: Vector3; at: Vector3 } {
  const R = planet.radius, { up, t, s } = tangents();
  const tilt = (m: number) => up.clone().addScaledVector(t, m / R).normalize();
  switch (id) {
    case 'weit':
      return { eye: up.clone().addScaledVector(s, 0.6).normalize().multiplyScalar(R * 3.4), at: new Vector3() };
    case 'umlauf':
      return { eye: tilt(-0.35 * R).multiplyScalar(R * 1.6), at: up.clone().multiplyScalar(R * 0.9) };
    case 'hoch': {
      const eye = groundAt(tilt(-0.1 * R), 0.12 * R);
      return { eye, at: groundAt(tilt(0.12 * R)) };
    }
    case 'tief': {
      const eye = groundAt(tilt(-0.02 * R), Math.max(4, 0.012 * R));
      return { eye, at: groundAt(tilt(0.05 * R)) };
    }
    case 'boden': {
      const eye = groundAt(tilt(-0.004 * R), 1.8);
      return { eye, at: groundAt(tilt(0.02 * R), 1.8) };
    }
  }
}

function place(v: { eye: Vector3; at: Vector3 }) {
  const eye = v.eye;
  const up = eye.clone().normalize();
  root.position.copy(eye).negate();
  camera.up.copy(up);
  camera.position.set(0, 0, 0);
  camera.lookAt(v.at.clone().sub(eye));
  camera.updateMatrixWorld();
  L.uCentreView.value.copy(eye).negate().applyMatrix4(camera.matrixWorldInverse);
  setDetailOrigin(eye);
  body!.placeWater();
  const p = planet, sea = p.seaLevel ?? 0;
  const atm = p.airless ? 0 : 1 - smooth(p.sky.fadeStart * k(), p.sky.top * k(), eye.length() - p.radius - sea);
  sky!.update(eye, v.at.clone().sub(eye).normalize(), 0, atm);
  // fog and light as in main.ts, with the haze near the ground
  const thin = Math.max(atm, 0.001) ** 2;
  const hz = p.sky.haze;
  const over = eye.length() - p.radius - Math.max(body!.ground.height(up), p.seaLevel ?? -Infinity);
  const hazed = hz ? 1 - smooth(hz.low, hz.high, over) : 0;
  fog.near = p.airless ? 1e9 : (hz ? p.sky.fogNear + (hz.near - p.sky.fogNear) * hazed : p.sky.fogNear) / thin;
  fog.far = p.airless ? 2e9 : (hz ? p.sky.fogFar + (hz.far - p.sky.fogFar) * hazed : p.sky.fogFar) / thin;
  const light = sky!.light;
  if (sky!.air) {
    fog.color.copy(light.fog);
    if (hz) fog.color.lerp(new Color(hz.tint), hz.amount * hazed);
    sun.color.copy(SUN_COLOR).multiply(light.sun);
    hemi.color.set(p.sky.zenith).lerp(NIGHT_LIGHT, 1 - light.day);
    hemi.intensity = LOOK.ambient * (0.3 + 0.7 * atm * light.day);
  } else {
    // a planet with a plain sky (no scattering: Dorn, Esse, Glas): the fog in the colour of its horizon
    sun.color.copy(SUN_COLOR);
    fog.color.set(p.sky.horizon);
    if (hz) fog.color.lerp(new Color(hz.tint), hz.amount * hazed);
    hemi.color.set(p.sky.zenith);
    hemi.intensity = LOOK.ambient * (0.3 + 0.7 * atm);
  }
  const ground = up.clone().multiplyScalar(p.radius + Math.max(body!.ground.height(up), p.seaLevel ?? -Infinity));
  placeShadow(sun, sunDir, eye, ground, up, v.at.clone().sub(eye).normalize());
}

// ---------- drawing ----------
const captions = document.getElementById('captions')!;
const status = document.getElementById('status')!;
let busy: Promise<void> | null = null;
let again = false;

/** builds the ground for each view shown and draws it; calls while it works make it go once more */
async function show() {
  if (busy) {
    again = true;
    return busy;
  }
  busy = (async () => {
    do {
      again = false;
      document.body.dataset.ready = '';
      status.textContent = 'baut …';
      const W = stage.clientWidth, H = stage.clientHeight;
      renderer.setSize(W, H);
      const views = state.sheet ? VIEWS.map((v) => v.id) : [state.view];
      const cols = state.sheet ? 3 : 1, rows = state.sheet ? 2 : 1;
      const w = Math.floor(W / cols), h = Math.floor(H / rows);
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, W, H);
      renderer.setViewport(0, 0, W, H);
      renderer.clear();
      captions.innerHTML = '';
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      L.uLayer.value = LAYERS.findIndex((l) => l.id === state.layer);
      // the painted detail only in the colours of the game, not over the false colours
      detailUniforms.uDetail.value.x = L.uLayer.value === 0 ? 1 : 0;
      for (let i = 0; i < views.length; i++) {
        const v = viewOf(views[i]);
        await body!.prebuild(v.eye);
        body!.finds.update(0);
        body!.terrain.group.traverse((o) => {
          const m = (o as Mesh).material as MeshToonMaterial;
          if (m?.isMeshToonMaterial) patchGround(m);
        });
        place(v);
        const x = (i % cols) * w, y = Math.floor(i / cols) * h;
        renderer.setViewport(x, H - y - h, w, h);
        renderer.setScissor(x, H - y - h, w, h);
        renderer.render(scene, camera);
        if (state.sheet) {
          const cap = document.createElement('div');
          cap.className = 'cap';
          cap.style.cssText = `left:${x}px;top:${y}px`;
          cap.textContent = VIEWS.find((x) => x.id === views[i])!.name;
          captions.append(cap);
        }
      }
      renderer.setScissorTest(false);
    } while (again);
    status.textContent = '';
    document.body.dataset.ready = '1';
  })();
  await busy;
  busy = null;
}

// ---------- figures over the whole planet ----------
/** even directions on the sphere (golden angle); heights and slopes there */
function stats() {
  const p = planet, g = makeGround(p, BODIES[state.body].sites), R = p.radius, sea = p.seaLevel ?? -Infinity, wet = p.seaLevel !== null;
  const N = 6000, e = 2;
  const land: number[] = [];
  const classes = [0, 0, 0, 0, 0];
  let water = 0, deepest = 0;
  const biome = classify(p), biomes = new Map<BiomeId, number>();
  const d = new Vector3(), a = new Vector3(), b = new Vector3(), pa = new Vector3(), pb = new Vector3(), p0 = new Vector3(), n = new Vector3();
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), th = golden * i;
    d.set(Math.cos(th) * r, y, Math.sin(th) * r);
    const h = g.height(d);
    if (wet && h < sea) {
      water++;
      deepest = Math.min(deepest, h - sea);
      continue;
    }
    land.push(h - (wet ? sea : 0));
    // slope from two neighbours e metres away
    a.set(0, 1, 0).cross(d).normalize();
    b.crossVectors(d, a);
    p0.copy(d).multiplyScalar(R + h);
    pa.copy(d).addScaledVector(a, e / R).normalize();
    pa.multiplyScalar(R + g.height(pa)).sub(p0);
    pb.copy(d).addScaledVector(b, e / R).normalize();
    pb.multiplyScalar(R + g.height(pb)).sub(p0);
    n.crossVectors(pa, pb).normalize();
    const s = 1 - Math.abs(n.dot(d));
    classes[s < 0.0603 ? 0 : s < 0.1 ? 1 : s < 0.2 ? 2 : s < 0.293 ? 3 : 4]++;
    const bi = biome(d, h, s);
    biomes.set(bi, (biomes.get(bi) ?? 0) + 1);
  }
  land.sort((x, y) => x - y);
  const pct = (x: number, of = N) => `${((100 * x) / of).toFixed(0)} %`;
  const at = (f: number) => (land.length ? land[Math.min(land.length - 1, Math.floor(f * land.length))] : 0).toFixed(0);
  const nLand = land.length || 1;
  const rows: [string, string][] = [
    ...(wet ? ([['Meer', pct(water)], ['tiefste Stelle', `${deepest.toFixed(0)} m`]] as [string, string][]) : []),
    ['Land: Mitte / 90 % / höchste', `${at(0.5)} / ${at(0.9)} / ${at(1)} m`],
    ['landbar (bis 20°)', pct(classes[0], nLand)],
    ['flach (bis 26°)', pct(classes[1], nLand)],
    ['Erde (bis 37°)', pct(classes[2], nLand)],
    ['Fels, begehbar (bis 45°)', pct(classes[3], nLand)],
    ['zu steil (über 45°)', pct(classes[4], nLand)],
    // the biomes as shares of the land (the colours blend between them; counted is the one that dominates)
    ...(p.airless ? [] : (['strand', 'wald', 'wiese', 'savanne', 'fels', 'schnee'] as BiomeId[]).map((b): [string, string] => [`Biom ${BIOME_NAME[b]}`, pct(biomes.get(b) ?? 0, nLand)])),
  ];
  document.getElementById('stats')!.innerHTML = `<table>${rows.map(([x, y]) => `<tr><td>${x}</td><td>${y}</td></tr>`).join('')}</table>`;
  (window as unknown as { werkstatt: { figures?: unknown } }).werkstatt.figures = Object.fromEntries(rows);
}

// ---------- the panel ----------
const hex6 = (n: number) => n.toString(16).padStart(6, '0');
let rebuildTimer = 0;
function changed() {
  syncUrl();
  clearTimeout(rebuildTimer);
  rebuildTimer = window.setTimeout(() => {
    makeBody();
    void show();
  }, 250);
}

function buildPanel() {
  const terr = document.getElementById('terrain')!;
  terr.innerHTML = '';
  for (const [key, [min, max, step]] of Object.entries(RANGES)) {
    const row = document.createElement('label');
    row.className = 'row';
    const val = (planet.terrain as unknown as Record<string, number>)[key];
    row.innerHTML = `<span>${key}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}"><output>${val}</output>`;
    const input = row.querySelector('input')!, out = row.querySelector('output')!;
    input.oninput = () => {
      (planet.terrain as unknown as Record<string, number>)[key] = Number(input.value);
      out.textContent = input.value;
      changed();
    };
    terr.append(row);
  }
  const pal = document.getElementById('palette')!;
  pal.innerHTML = '';
  for (const key of PALETTE_KEYS) {
    const row = document.createElement('label');
    row.className = 'row';
    row.innerHTML = `<span>${key}</span><input type="color" value="#${hex6(planet.palette[key])}"><output>${hex6(planet.palette[key])}</output>`;
    const input = row.querySelector('input')!, out = row.querySelector('output')!;
    input.oninput = () => {
      planet.palette[key] = parseInt(input.value.slice(1), 16);
      out.textContent = input.value.slice(1);
      changed();
    };
    pal.append(row);
  }
  const snowRow = document.createElement('label');
  snowRow.className = 'row';
  snowRow.innerHTML = `<span>snowLine</span><input type="range" min="0" max="1000" step="10" value="${Math.min(1000, planet.palette.snowLine)}"><output>${planet.palette.snowLine}</output>`;
  const si = snowRow.querySelector('input')!, so = snowRow.querySelector('output')!;
  si.oninput = () => {
    planet.palette.snowLine = Number(si.value);
    so.textContent = si.value;
    changed();
  };
  pal.append(snowRow);
}

/** the address holds what differs from the data file */
function syncUrl() {
  const base = BODIES[state.body].planet, out = new URLSearchParams();
  out.set('body', state.body);
  out.set('view', state.view);
  out.set('layer', state.layer);
  if (state.sheet) out.set('sheet', '');
  for (const key of Object.keys(RANGES)) {
    const v = (planet.terrain as unknown as Record<string, number>)[key];
    if (v !== (base.terrain as unknown as Record<string, number>)[key]) out.set('p.' + key, String(v));
  }
  for (const key of PALETTE_KEYS) if (planet.palette[key] !== base.palette[key]) out.set('c.' + key, hex6(planet.palette[key]));
  if (planet.palette.snowLine !== base.palette.snowLine) out.set('snowLine', String(planet.palette.snowLine));
  history.replaceState(null, '', '?' + out.toString().replace(/sheet=(&|$)/, 'sheet$1'));
  updateBar();
}

/** the changed values as lines for src/data/planets/<body>.ts */
function asData(): string {
  const t = Object.entries(planet.terrain).filter(([key]) => key !== 'craters').map(([key, v]) => `    ${key}: ${v},`).join('\n');
  const c = (Object.entries(planet.palette) as [keyof Palette, number][])
    .map(([key, v]) => `    ${key}: ${key === 'snowLine' ? v : '0x' + hex6(v)},`).join('\n');
  return `  terrain: {\n${t}\n  },\n  palette: {\n${c}\n  },`;
}

function updateBar() {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-body]')) b.classList.toggle('on', b.dataset.body === state.body);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-view]')) b.classList.toggle('on', !state.sheet && b.dataset.view === state.view);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-layer]')) b.classList.toggle('on', b.dataset.layer === state.layer);
  document.getElementById('sheet')!.classList.toggle('on', state.sheet);
  document.getElementById('legend')!.dataset.layer = state.layer;
}

function buildBar() {
  const add = (id: string, attr: string, items: { id: string; name: string }[], go: (v: string) => void) => {
    const el = document.getElementById(id)!;
    items.forEach((it, i) => {
      const b = document.createElement('button');
      b.dataset[attr] = it.id;
      b.innerHTML = `${it.name}${attr === 'view' ? `<kbd>${i + 1}</kbd>` : ''}`;
      b.onclick = () => go(it.id);
      el.append(b);
    });
  };
  add('bodies', 'body', [{ id: 'mira', name: 'Mira' }, { id: 'pip', name: 'Pip' }, { id: 'dorn', name: 'Dorn' }, { id: 'esse', name: 'Esse' }, { id: 'glas', name: 'Glas' }], (id) => choose('body', id));
  add('views', 'view', VIEWS.map((v) => ({ id: v.id, name: v.name })), (id) => choose('view', id));
  add('layers', 'layer', LAYERS.map((l) => ({ id: l.id, name: l.name })), (id) => choose('layer', id));
  document.getElementById('sheet')!.onclick = () => choose('sheet', '');
  document.getElementById('reset')!.onclick = () => {
    planet = edited(state.body);
    buildPanel();
    changed();
  };
  document.getElementById('copy')!.onclick = () => {
    const text = asData();
    (document.getElementById('data') as HTMLTextAreaElement).value = text;
    void navigator.clipboard?.writeText(text).catch(() => {});
  };
}

function choose(what: string, value: string) {
  if (what === 'body' && value !== state.body) {
    state.body = value;
    planet = edited(value);
    buildPanel();
    makeBody();
  }
  if (what === 'view') {
    state.view = value as ViewId;
    state.sheet = false;
  }
  if (what === 'layer') state.layer = value as LayerId;
  if (what === 'sheet') state.sheet = !state.sheet;
  syncUrl();
  void show();
}

addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).tagName === 'INPUT') return;
  const i = Number(e.key) - 1;
  if (i >= 0 && i < VIEWS.length) choose('view', VIEWS[i].id);
  else if (e.key === 's' || e.key === 'S') choose('sheet', '');
  else if (e.key === 'f' || e.key === 'F') choose('layer', LAYERS[(LAYERS.findIndex((l) => l.id === state.layer) + 1) % LAYERS.length].id);
});
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => void show(), 150);
});

(window as unknown as { werkstatt: unknown }).werkstatt = { show, choose, state, asData };
buildBar();
buildPanel();
makeBody();
syncUrl();
void show();
