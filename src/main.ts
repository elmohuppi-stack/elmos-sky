// Phase 0: stand at the crash site on Mira and walk around, in first, third or second person (V).
// Camera-relative rendering: the camera stays at the origin and the world is moved by minus the eye
// position every frame, so the GPU only ever sees small numbers (TECHNICAL_ARCHITECTURE, 2.1).
import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, PCFShadowMap, PerspectiveCamera, Quaternion, Scene,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { Input } from './core/input';
import { MIRA } from './data/planets/mira';
import { MIRA_SITES } from './data/sites/mira';
import { GENERATOR_VERSION } from './gen/height';
import { Avatar } from './player/avatar';
import { VIEW_LABEL, Views } from './player/views';
import { eyePos, latLon, newWalker, noWalkInput, stepWalker, WALK, type Walker } from './player/walker';
import { DebugPanel } from './ui/debug';
import { Body } from './world/world';

const query = new URLSearchParams(location.search);
/** ?autostart skips the start screen (for automated checks), &autowalk walks straight ahead */
const AUTOSTART = query.has('autostart');
const AUTOWALK = query.has('autowalk');
/** ?terrain=main builds the terrain on the main thread instead of in workers (for comparing) */
const TERRAIN_WORKERS = query.get('terrain') !== 'main';
const STEP = 1 / 120;
const version = `${__APP_VERSION__} · ${__APP_COMMIT__ || 'ohne Commit'} · ${__APP_BUILT__}`;

// ---------- renderer, scene, camera ----------
const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.prepend(renderer.domElement);

const scene = new Scene();
const camera = new PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 80000);
scene.add(camera);
const root = new Group(); // the planet frame, moved so the eye sits at the origin
scene.add(root);

const sky = MIRA.sky;
scene.background = new Color(sky.horizon);
scene.fog = new Fog(sky.horizon, sky.fogNear, sky.fogFar);
scene.add(new HemisphereLight(sky.zenith, 0x6b5a45, 1.1));
const sun = new DirectionalLight(0xfff1dc, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.12;
const sc = sun.shadow.camera;
sc.left = sc.bottom = -70;
sc.right = sc.top = 70;
sc.near = 1;
sc.far = 600;
scene.add(sun, sun.target);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- the body and the player ----------
const startSite = MIRA_SITES.find((s) => s.kind === 'start')!;
const steleSite = MIRA_SITES.find((s) => s.id === 'stele-1')!;
const startUp = new Vector3(startSite.dir.x, startSite.dir.y, startSite.dir.z).normalize();
const toStele = new Vector3(steleSite.dir.x, steleSite.dir.y, steleSite.dir.z).sub(startUp);
toStele.addScaledVector(startUp, -toStele.dot(startUp)).normalize();
const side = new Vector3().crossVectors(toStele, startUp);

// the sun stands still in the planet frame for now (day and night come in phase 3): afternoon light
// at the crash site, from the side of the stele
const sunDir = startUp.clone().multiplyScalar(0.75).addScaledVector(toStele, 0.45).addScaledVector(side, -0.5).normalize();

let body: Body;
let walker: Walker;
/** the ground around the player is built: the game can be played (and measured) */
let ready = false;

function spawnAtStart() {
  // behind and beside the wreck, so it lies ahead on the left, looking towards the stele on its hill
  const dir = startUp.clone().addScaledVector(side, 7 / body.planet.radius).addScaledVector(toStele, -14 / body.planet.radius).normalize();
  walker = newWalker(body.walk, dir, toStele);
}

async function buildBody(radius: number) {
  const keep = walker ? walker.pos.clone().normalize() : null;
  const fwd = walker?.fwd.clone();
  ready = false;
  body?.dispose();
  const b = (body = new Body({ ...MIRA, radius }, MIRA_SITES, TERRAIN_WORKERS));
  root.add(body.group);
  if (keep) walker = newWalker(body.walk, keep, fwd);
  else spawnAtStart();
  await body.prebuild(eyePos(walker, new Vector3()));
  // a newer size may have been chosen meanwhile
  if (b === body) ready = true;
}
void buildBody(MIRA.radius);

const avatar = new Avatar();
root.add(avatar.root);
const views = new Views();
/** ?view=first|second starts in that view (for automated screenshots) */
const startView = query.get('view');
if (startView === 'first' || startView === 'second') views.view = startView;

// ---------- input, pause and start screen ----------
const input = new Input(renderer.domElement);
const startEl = document.getElementById('start')!;
const hud = document.getElementById('hud')!;
document.getElementById('version')!.textContent = version;
document.getElementById('start-version')!.textContent = `Version ${version} · Generator v${GENERATOR_VERSION}`;
const look = { sensitivity: 0.0022 };

let running = AUTOSTART;
let started = AUTOSTART;
startEl.classList.toggle('hidden', running);

startEl.addEventListener('click', () => {
  renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
});
renderer.domElement.addEventListener('click', () => {
  if (!document.pointerLockElement) renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
});
// Esc always ends the pointer lock and cannot be caught, so the pause follows the lock
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  running = locked || AUTOSTART;
  if (locked) started = true;
  startEl.classList.toggle('hidden', running);
  document.getElementById('start-go')!.textContent = started ? 'Pausiert · klicken zum Weiterspielen' : 'Klicken zum Starten';
});

// ---------- debug panel ----------
const debug = new DebugPanel(document.body);
debug.slider({ label: 'Gehen m/s', get: () => WALK.walk, set: (v) => (WALK.walk = v), min: 1, max: 10, step: 0.5 });
debug.slider({ label: 'Rennen m/s', get: () => WALK.run, set: (v) => (WALK.run = v), min: 2, max: 20, step: 0.5 });
debug.slider({ label: 'Sprung m/s', get: () => WALK.jump, set: (v) => (WALK.jump = v), min: 1, max: 12, step: 0.1 });
debug.slider({ label: 'Schwerkraft', get: () => body.walk.g, set: (v) => (body.walk.g = v), min: 0.5, max: 20, step: 0.5 });
debug.slider({ label: 'Blickhöhe m', get: () => WALK.eye, set: (v) => (WALK.eye = v), min: 0.5, max: 3, step: 0.05 });
debug.slider({ label: 'Maus', get: () => look.sensitivity * 1000, set: (v) => (look.sensitivity = v / 1000), min: 0.5, max: 6, step: 0.1 });
debug.choice({
  label: 'Planetenradius',
  options: [2500, 5000, 10000, 20000].map((r) => ({ label: `${r / 1000} km${r === MIRA.radius ? ' (GDD)' : ''}`, value: r })),
  get: () => body.planet.radius,
  set: (r) => buildBody(r),
});
debug.button('Zurück zur Absturzstelle', () => {
  spawnAtStart();
  void body.prebuild(eyePos(walker, new Vector3()));
});

// for automated checks with a headless browser (scripts/messung.mjs)
Object.assign(window, {
  frontier: {
    get walker() { return walker; },
    get body() { return body; },
    get ready() { return ready; },
    debug,
  },
});

// ---------- loop ----------
const eye = new Vector3(), cam = new Vector3(), q = new Quaternion();
const crosshair = document.getElementById('crosshair')!;
let last = performance.now();
let acc = 0;

function frame(now: number) {
  const ms = now - last;
  last = now;
  const dt = Math.min(0.1, ms / 1000); // a tab in the background must not cause a huge jump
  const t0 = performance.now();

  if (input.hit('F2')) debug.toggle();
  const m = input.mouse();
  views.zoom(input.wheel());
  if (running && input.hit('KeyV')) views.next();
  if (running && ready) {
    const wi = noWalkInput();
    wi.z = (input.held('KeyW') ? 1 : 0) - (input.held('KeyS') ? 1 : 0) || (AUTOWALK ? 1 : 0);
    wi.x = (input.held('KeyD') ? 1 : 0) - (input.held('KeyA') ? 1 : 0);
    wi.run = input.held('ShiftLeft') || input.held('ShiftRight');
    wi.jump = input.held('Space');
    wi.yaw = m.dx * look.sensitivity;
    wi.pitch = -m.dy * look.sensitivity;
    acc += dt;
    while (acc >= STEP) {
      stepWalker(walker, wi, body.walk, STEP);
      wi.yaw = wi.pitch = 0;
      acc -= STEP;
    }
  }
  input.endFrame();

  const up = walker.pos.clone().normalize();
  const speed = walker.vel.clone().addScaledVector(up, -walker.vel.dot(up)).length();
  avatar.update(walker, speed, running ? dt : 0);
  avatar.root.visible = views.view !== 'first';
  crosshair.classList.toggle('hidden', views.view !== 'first');
  eyePos(walker, eye);
  views.place(walker, body.walk, cam, q);
  root.position.copy(cam).negate();
  camera.quaternion.copy(q);
  body.update(eye);
  // the shadow box follows the player
  sun.position.copy(sunDir).multiplyScalar(300);
  sun.target.position.set(0, 0, 0);

  renderer.render(scene, camera);
  const work = performance.now() - t0;
  debug.frame(ms);

  const overSea = walker.pos.length() - body.planet.radius - (body.planet.seaLevel ?? 0);
  const ll = latLon(walker.pos);
  const toStart = up.distanceTo(startUp) * body.planet.radius;
  hud.innerHTML = `<div class="place">${body.planet.name}</div><div class="dim">${VIEW_LABEL[views.view]} · ${overSea.toFixed(0)} m über dem Meer · ${toStart < 60 ? 'an der Absturzstelle' : `${toStart.toFixed(0)} m bis zur Absturzstelle`}</div>`;

  const f = debug.frameStats(), st = body.terrain.stats(), info = renderer.info.render;
  debug.show([
    `${f.fps.toFixed(0)} fps · Bild ${f.median.toFixed(1)} ms · 5 % ${f.p95.toFixed(1)} ms`,
    `Arbeit ${work.toFixed(1)} ms · Draw Calls ${info.calls} · Dreiecke ${(info.triangles / 1000).toFixed(0)} k`,
    `Chunks ${st.visible}/${st.meshes} · Stufe ${st.finest}/${body.terrain.maxLevel} · Warteschlange ${st.queued} · ${body.terrain.inWorkers ? 'Worker' : 'Hauptfaden'}`,
    `Breite ${ll.lat.toFixed(4)}° · Länge ${ll.lon.toFixed(4)}°`,
    `Höhe ${overSea.toFixed(1)} m · ${walker.onGround ? 'am Boden' : 'in der Luft'} · ${speed.toFixed(1)} m/s`,
  ]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
