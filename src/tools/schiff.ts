// The ship mockup (ROADMAP phase 3): the drafts for the final ship model (src/ship/designs.ts) side by side,
// each landed with the explorer beside it, hovering with the engines pointing down, and in flight with the
// engines turned back and the legs folded. Not part of the game's build. Draws only when something changes,
// unless the ships turn.
//
//   npm run dev, then /schiff.html   (?licht=tag|nacht&kanzel=zu|auf&drehen=aus|an)
import {
  CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, PCFShadowMap, PerspectiveCamera, Quaternion, Scene, SRGBColorSpace, Vector3,
  WebGLRenderer, Mesh,
} from 'three';
import { MIRA } from '../data/planets/mira';
import { Avatar } from '../player/avatar';
import { LOOK, lookUniforms } from '../render/look';
import { setupShadow } from '../render/shadow';
import { toon } from '../render/toon';
import { SHIP_CHOICE, SHIP_DRAFTS } from '../ship/designs';
import type { Ship, ShipMode } from '../ship/flight';
import { ShipModel } from '../ship/model';

const query = new URLSearchParams(location.search);
const state = {
  licht: query.get('licht') === 'nacht' ? 'nacht' : 'tag',
  kanzel: query.get('kanzel') === 'auf' ? 'auf' : 'zu',
  drehen: query.get('drehen') === 'an' ? 'an' : 'aus',
};

const stage = document.getElementById('stage')!;
const renderer = new WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.outputColorSpace = SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
stage.prepend(renderer.domElement);

const scene = new Scene();
const camera = new PerspectiveCamera(30, 1, 0.1, 500);
const hemi = new HemisphereLight(MIRA.sky.zenith, 0x6b5a45, LOOK.ambient);
const sun = new DirectionalLight(0xfff1dc, LOOK.sun);
setupShadow(sun);
const sc = sun.shadow.camera;
sc.left = sc.bottom = -12;
sc.right = sc.top = 12;
sc.near = 1;
sc.far = 90;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.position.set(16, 30, 20);
scene.add(hemi, sun, sun.target);

interface Pose {
  name: string;
  mode: ShipMode;
  /** height of the ship over the ground, m */
  lift: number;
  throttle: number;
  /** the camera: direction from the ship, distance, and the point it looks at (ship frame) */
  from: Vector3;
  dist: number;
  at: Vector3;
}
const POSES: Pose[] = [
  { name: 'gelandet', mode: 'landed', lift: 0, throttle: 0, from: new Vector3(-0.8, 0.32, 1), dist: 21, at: new Vector3(0, 1.8, 0.3) },
  { name: 'schwebt', mode: 'hover', lift: 2.6, throttle: 0.3, from: new Vector3(0.9, 0.12, -1), dist: 22, at: new Vector3(0, 1.6, -0.5) },
  { name: 'fliegt', mode: 'flight', lift: 5, throttle: 0.75, from: new Vector3(-1, 0.5, 0.15), dist: 22, at: new Vector3(0, 1.8, 0) },
];

const groundMat = toon({ color: MIRA.palette.grass }, { rim: false });
interface Cell { group: Group; model: ShipModel; ship: Ship; pose: Pose; draft: (typeof SHIP_DRAFTS)[number]; turn: Group }
const cells: Cell[] = [];
for (const draft of SHIP_DRAFTS) {
  for (const pose of POSES) {
    const group = new Group();
    const turn = new Group();
    group.add(turn);
    const model = new ShipModel(draft.id);
    turn.add(model.root);
    const ship = {
      pos: new Vector3(0, pose.lift, 0), vel: new Vector3(0, 0, pose.mode === 'flight' ? 60 : 0), q: new Quaternion(),
      throttle: pose.throttle, mode: pose.mode,
    } as unknown as Ship;
    // let the pods turn and the legs fold to where the pose leaves them
    for (let i = 0; i < 120; i++) model.update(ship, 0.05, { canopy: 0, pilot: pose.mode !== 'landed' });
    const ground = new Mesh(new CircleGeometry(16, 48).rotateX(-Math.PI / 2), groundMat);
    ground.receiveShadow = true;
    group.add(ground);
    if (pose.mode === 'landed') {
      // the explorer beside the left front leg, turned towards the camera
      const avatar = new Avatar();
      avatar.pose({ pos: new Vector3(4.2, 0, 4.6), q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -2.3), vel: new Vector3(), pitch: 0, speed: 0, airborne: false }, 0.016);
      turn.add(avatar.root);
    }
    group.visible = false;
    scene.add(group);
    cells.push({ group, model, ship, pose, draft, turn });
  }
}

function light() {
  const night = state.licht === 'nacht';
  scene.background = new Color(night ? 0x0c1530 : MIRA.sky.horizon);
  hemi.color.set(night ? 0x4a5c92 : MIRA.sky.zenith);
  hemi.intensity = LOOK.ambient * (night ? 0.55 : 1);
  sun.intensity = night ? 0 : LOOK.sun;
  lookUniforms.uRim.value = LOOK.rim * (night ? 0.2 : 1);
}

const captions = document.getElementById('captions')!;
let time = 0;
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight;
  renderer.setSize(W, H);
  const cols = SHIP_DRAFTS.length, rows = POSES.length;
  const head = 34, w = Math.floor(W / cols), h = Math.floor((H - head) / rows);
  renderer.setScissorTest(true);
  renderer.setClearColor(0x000000);
  renderer.clear();
  captions.innerHTML = '';
  SHIP_DRAFTS.forEach((d, c) => {
    const el = document.createElement('div');
    el.className = 'col';
    el.style.cssText = `left:${c * w}px;width:${w}px;height:${head}px`;
    el.innerHTML = `<b>${d.id === 'heute' ? 'heute' : d.id} · ${d.name}${d.id === SHIP_CHOICE ? ' · im Spiel' : ''}</b><span>${d.note}</span>`;
    captions.append(el);
  });
  const open = state.kanzel === 'auf' ? 1 : 0;
  cells.forEach((cell, i) => {
    const c = Math.floor(i / rows), r = i % rows;
    const x = c * w, y = head + r * h;
    for (const o of cells) o.group.visible = o === cell;
    cell.turn.rotation.y = state.drehen === 'an' ? time * 0.35 : 0;
    cell.model.update(cell.ship, state.drehen === 'an' ? 1 / 60 : 0.0001, { canopy: cell.pose.mode === 'landed' ? open : 0, pilot: cell.pose.mode !== 'landed' || open > 0 });
    const p = cell.pose;
    const at = p.at.clone().add(new Vector3(0, p.lift, 0));
    camera.aspect = w / h;
    camera.position.copy(at).addScaledVector(p.from.clone().normalize(), p.dist);
    camera.lookAt(at);
    camera.updateProjectionMatrix();
    renderer.setViewport(x, H - y - h, w, h);
    renderer.setScissor(x, H - y - h, w, h);
    renderer.render(scene, camera);
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    cap.innerHTML = `<span>${p.name}</span>`;
    captions.append(cap);
  });
  renderer.setScissorTest(false);
  for (const [key, v] of Object.entries(state)) {
    for (const b of document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`)) b.classList.toggle('on', b.dataset[key] === v);
  }
  const q = new URLSearchParams(location.search);
  for (const [key, v] of Object.entries(state)) q.set(key, v);
  history.replaceState(null, '', '?' + q.toString());
  document.body.dataset.ready = '1';
}

let running = false;
function loop() {
  if (state.drehen !== 'an') {
    running = false;
    return;
  }
  time += 1 / 60;
  draw();
  requestAnimationFrame(loop);
}

function choose(key: keyof typeof state, v: string) {
  state[key] = v;
  light();
  draw();
  if (state.drehen === 'an' && !running) {
    running = true;
    requestAnimationFrame(loop);
  }
}
for (const key of Object.keys(state) as (keyof typeof state)[]) {
  for (const b of document.querySelectorAll<HTMLButtonElement>(`[data-${key}]`)) b.onclick = () => choose(key, b.dataset[key]!);
}
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'l') choose('licht', state.licht === 'tag' ? 'nacht' : 'tag');
  if (k === 'k') choose('kanzel', state.kanzel === 'zu' ? 'auf' : 'zu');
  if (k === 'd') choose('drehen', state.drehen === 'aus' ? 'an' : 'aus');
});
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(draw, 150);
});
(window as unknown as { schiff: unknown }).schiff = { choose, state };
light();
choose('drehen', state.drehen);
