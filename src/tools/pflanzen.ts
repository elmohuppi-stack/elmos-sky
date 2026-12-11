// The plant mockup (ROADMAP phase 3): Mira's six species, each in three drafts, side by side in look D, by
// day and by night. Each cell shows one plant on its own ground with a figure of 1.7 m for scale. Not part
// of the game's build.
//
//   npm run dev, then /pflanzen.html   (?licht=tag|nacht)
import {
  Box3, CapsuleGeometry, CircleGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PCFShadowMap,
  PerspectiveCamera, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { MIRA } from '../data/planets/mira';
import { LOOK, lookUniforms } from '../render/look';
import { setupShadow } from '../render/shadow';
import { toon } from '../render/toon';
import { MIRA_CHOICE, MIRA_PLANTS } from '../world/plants';

const query = new URLSearchParams(location.search);
const state = { licht: query.get('licht') === 'nacht' ? 'nacht' : 'tag' };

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
sc.left = sc.bottom = -9;
sc.right = sc.top = 9;
sc.near = 1;
sc.far = 60;
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.position.set(14, 22, 18);
scene.add(hemi, sun, sun.target);

// each draft in its own group at the origin, shown one at a time
const glowMat = new MeshBasicMaterial({ vertexColors: true });
const figureMat = toon({ color: 0xf2ede4 });
const visorMat = toon({ color: 0x23272e });
interface Cell { group: Group; box: Box3; species: string; draft: string; name: string; where: string; chosen: boolean }
const cells: Cell[] = [];
for (const sp of MIRA_PLANTS) {
  for (const d of sp.drafts) {
    const g = new Group();
    const shape = d.build();
    const body = new Mesh(shape.body, toon({ vertexColors: true }));
    body.castShadow = body.receiveShadow = true;
    g.add(body);
    if (shape.glow) g.add(new Mesh(shape.glow, glowMat));
    const box = new Box3().setFromObject(g);
    const radius = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z);
    // the figure beside it, for scale
    const fig = new Group();
    const torso = new Mesh(new CapsuleGeometry(0.3, 0.75, 4, 10), figureMat);
    torso.position.y = 0.68;
    const head = new Mesh(new SphereGeometry(0.3, 14, 10), figureMat);
    head.position.y = 1.4;
    const visor = new Mesh(new SphereGeometry(0.2, 12, 8), visorMat);
    visor.position.set(0, 1.42, 0.16);
    visor.scale.set(1, 0.7, 0.6);
    for (const m of [torso, head]) m.castShadow = true;
    fig.add(torso, head, visor);
    fig.position.set(-(radius + 0.9), 0, 0.6);
    fig.rotation.y = 0.5;
    g.add(fig);
    // framed: the plant and the figure, not the ground disc
    const frame = box.clone().expandByObject(fig);
    const ground = new Mesh(new CircleGeometry(Math.max(4, radius + 2.6), 40).rotateX(-Math.PI / 2), toon({ color: MIRA.palette[sp.ground] }, { rim: false }));
    ground.receiveShadow = true;
    g.add(ground);
    g.visible = false;
    scene.add(g);
    cells.push({ group: g, box: frame, species: sp.name, draft: d.id, name: d.name, where: sp.where, chosen: MIRA_CHOICE[sp.id] === d.id });
  }
}

function light() {
  const night = state.licht === 'nacht';
  scene.background = new Color(night ? 0x0c1530 : MIRA.sky.horizon);
  hemi.color.set(night ? 0x4a5c92 : MIRA.sky.zenith);
  hemi.intensity = LOOK.ambient * (night ? 0.55 : 1);
  sun.intensity = night ? 0 : LOOK.sun;
  lookUniforms.uRim.value = LOOK.rim * (night ? 0.2 : 1);
  // glowing parts: pale by day, bright at night
  glowMat.color.setScalar(night ? 1.6 : 0.85);
}

const captions = document.getElementById('captions')!;
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight;
  renderer.setSize(W, H);
  const cols = MIRA_PLANTS.length, rows = 3;
  const head = 34, w = Math.floor(W / cols), h = Math.floor((H - head) / rows);
  renderer.setScissorTest(true);
  renderer.setClearColor(0x000000);
  renderer.clear();
  captions.innerHTML = '';
  MIRA_PLANTS.forEach((sp, c) => {
    const el = document.createElement('div');
    el.className = 'col';
    el.style.cssText = `left:${c * w}px;width:${w}px;height:${head}px`;
    el.innerHTML = `<b>${c + 1} · ${sp.name}</b><span>${sp.where}</span>`;
    captions.append(el);
  });
  cells.forEach((cell, i) => {
    const c = Math.floor(i / rows), r = i % rows;
    const x = c * w, y = head + r * h;
    for (const o of cells) o.group.visible = o === cell;
    // frame the plant and the figure from the front, a little from above
    const size = cell.box.getSize(new Vector3()), centre = cell.box.getCenter(new Vector3());
    camera.aspect = w / h;
    const fit = Math.max(size.y / 2 / Math.tan((camera.fov * Math.PI) / 360), size.x / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect) * 1.15;
    camera.position.copy(centre).add(new Vector3(0.35, 0.32, 1).normalize().multiplyScalar(fit + size.z / 2));
    camera.lookAt(centre);
    camera.updateProjectionMatrix();
    renderer.setViewport(x, H - y - h, w, h);
    renderer.setScissor(x, H - y - h, w, h);
    renderer.render(scene, camera);
    const cap = document.createElement('div');
    cap.className = 'cap';
    cap.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    cap.innerHTML = `<span>${cell.draft} · ${cell.name}${cell.chosen ? ' · <b>im Spiel</b>' : ''}</span>`;
    captions.append(cap);
  });
  renderer.setScissorTest(false);
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-licht]')) b.classList.toggle('on', b.dataset.licht === state.licht);
  const q = new URLSearchParams(location.search);
  q.set('licht', state.licht);
  history.replaceState(null, '', '?' + q.toString());
  document.body.dataset.ready = '1';
}

function choose(licht: string) {
  state.licht = licht;
  light();
  draw();
}
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-licht]')) b.onclick = () => choose(b.dataset.licht!);
addEventListener('keydown', (e) => {
  if (e.key === 'l' || e.key === 'L') choose(state.licht === 'tag' ? 'nacht' : 'tag');
});
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(draw, 150);
});
(window as unknown as { pflanzen: unknown }).pflanzen = { choose, state };
light();
draw();
