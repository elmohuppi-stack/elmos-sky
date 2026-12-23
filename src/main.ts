// Phase 1: at the crash site on Mira, on foot (first, third or second person with V) or in the ship:
// get in with E, take off and land with G, hover and fly (src/ship/).
// Phase 1b: F sends a scan pulse, E held analyses a find up close, TAB opens the codex (src/systems/). The
// scanner, the codex and the rest talk over the event bus (src/core/events.ts).
// Phase 2: Pip is a body one can land and walk on; near it everything is computed in its frame (universe/frames.ts).
// Camera-relative rendering: the camera stays at the origin and the world is moved by minus the eye
// position every frame, so the GPU only ever sees small numbers (TECHNICAL_ARCHITECTURE, 2.1).
import {
  Color, DirectionalLight, Fog, Group, HemisphereLight, type InstancedMesh, Matrix4, type Mesh, type Object3D, PCFShadowMap, PerspectiveCamera, Quaternion, Scene,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { Sound, type Tone } from './audio/sound';
import { newBus } from './core/events';
import { Input } from './core/input';
import { Keymap } from './core/keys';
import { CATEGORY_LABEL } from './data/codex';
import { MIRA_FINDS } from './data/finds/mira';
import { MIRA_DEPOSITS } from './data/deposits/mira';
import { GLAS_DEPOSITS } from './data/deposits/glas';
import { MIRA_CAVE } from './data/cave/mira';
import { PlanetMap, dirOf, planeOf, type MapMark, type MapView, type PlaneFrame, type Point } from './ui/planetmap';
import { MapKnowledge, MAPKNOW } from './systems/mapknow';
import { CREATURE_NAMES, PLANT_NAMES } from './data/scannames';
import { frameOf } from './world/place';
import { RESOURCES, resource, type ResourceId } from './data/resources';
import { PLANET_FINDS } from './data/finds/planets';
import { MIRA } from './data/planets/mira';
import { PIP } from './data/planets/pip';
import { PLANETS } from './data/planets';
import { EXPEDITION } from './data/ships/expedition';
import { MIRA_SITES } from './data/sites/mira';
import { SITES, START_PLACES } from './data/sites';
import { HOME_SYSTEM } from './data/system';
import { eclipseShare } from './universe/eclipse';
import { tideAt } from './universe/tide';
import { MIRA_TIDE } from './data/tide';
import type { SiteData } from './data/types';
import { GENERATOR_VERSION } from './gen/height';
import { smooth } from './gen/noise';
import { Avatar } from './player/avatar';
import { VIEW_LABEL, Views } from './player/views';
import { eyePos, latLon, newWalker, noWalkInput, stepWalker, WALK, type Walker } from './player/walker';
import { SHIP_VIEW_LABEL, ShipCamera } from './ship/camera';
import { CENTRE_Y, gearClearance, type GroundCheck, landingCheck, MODE_LABEL, newShip, noShipInput, shipColliders, shipPoint, type SpaceInfo, stepShip, type Ship, type ShipInput } from './ship/flight';
import { Boarding, seatQuat } from './ship/boarding';
import { Explosion } from './ship/explosion';
import { LandingMarker } from './ship/marker';
import { ShipModel } from './ship/model';
import { setDetailOrigin } from './render/detail';
import { LOOK, lookUniforms } from './render/look';
import { placeShadow, resizeShadow, setupShadow } from './render/shadow';
import { underWater, waterTime } from './render/water';
import { Caustics } from './render/caustics';
import { DISC_FROM, Sky, type LocalSky } from './render/sky';
import { FishSchool, findSchoolSpot } from './world/fish';
import { Codex } from './systems/codex';
import { closeGuide, initGuide } from './ui/guide';
import { KeySettings } from './ui/keysettings';
import { clearSave, loadCodex, loadDeposits, loadInventory, saveCodex, saveDeposits, saveInventory } from './save/store';
import { Inventory } from './systems/inventory';
import { InventoryView } from './ui/inventory';
import { Menu, MENU_TABS, type MenuTab } from './ui/menu';
import { HelpView } from './ui/help';
import { Research } from './systems/research';
import { shipGoal } from './systems/goal';
import { StationView } from './ui/station';
import { DEPOSIT, DEPOSIT_YIELD } from './world/deposits';
import { loadMapKnow, loadModules, loadResearch, saveMapKnow, saveModules, saveResearch } from './save/store';
import { MODULES, module as moduleData } from './data/modules';
import { MILESTONES } from './data/research';
import { MODI, MODUS_GIVEN, type Modus } from './data/modus';
import { Receiver, type Source } from './systems/signal';
import { OBSERVATORY, RESONANZ, RUIN } from './data/puzzles';
import { aimedAt, shadowed } from './systems/puzzles';
import { Resonance } from './systems/resonance';
import { addressOf } from './universe/address';
import { MIRA_WEG } from './data/weg';
import { GLAS_WAERME } from './data/waerme';
import { Modules, clearOf, flatEnough, labHere, labPowered, respawnDir, scannerCovers, sheltered, type PlacedModule } from './systems/modules';
import { chord, type Dir } from './gen/vec';
import { blueprint } from './data/research';
import { BRUMMEL, fragmentLine, goalHintText, hintText } from './data/brummel';
import { Singing } from './systems/singing';
import { HintClock } from './systems/hints';
import { BREATH, Breath, breathCapacity } from './systems/breath';
import { AirGauge } from './ui/air';
import { HeatGauge } from './ui/heat';
import { HAZARDS } from './data/hazards';
import { Shield, heatExposed, inShade, inStorm } from './systems/hazard';
import { directionOf, parseAddress, type Address } from './universe/address';
import { inView, rate } from './systems/photo';
import { SCAN, Scanner } from './systems/scanner';
import { GRAPHICS, loadSettings, RADII, saveSettings, type Graphics } from './settings';
import { type FrameState, pickFrame, rebase } from './universe/frames';
import { Day } from './universe/day';
import { aimedTarget, closingSpeed, driftAt, eta, fmtDistance, fmtDuration, type NavTarget, nextTarget, surfaceDistance } from './universe/nav';
import { bodyPosition, bodyVelocity, orbitFrame } from './universe/orbits';
import { CodexView } from './ui/codex';
import { DebugPanel } from './ui/debug';
import { Horizon } from './ui/horizon';
import { ScanMarkers } from './ui/markers';
import { NavMarkers } from './ui/nav';
import { PLATFORM_ID, type MapBody, SystemMap } from './ui/systemmap';
import { startFacing } from './world/props';
import { glowNight, swayClock } from './world/scatter';
import { Surroundings } from './world/surroundings';
import { Body } from './world/world';

const query = new URLSearchParams(location.search);
/** ?autostart skips the start screen (for automated checks), &autowalk walks straight ahead */
const AUTOSTART = query.has('autostart');
const AUTOWALK = query.has('autowalk');
/** ?terrain=main builds the terrain on the main thread instead of in workers (for comparing) */
const TERRAIN_WORKERS = query.get('terrain') !== 'main';
/** geomorphing of the terrain (debug panel; &morph=off to compare) */
let morphOn = query.get('morph') !== 'off';
/** ?ship starts in the ship (for automated checks and screenshots) */
const START_IN_SHIP = query.has('ship');
/** W A S D and the arrow keys */
/** walking up to the ship this close (m from its centre) lets one get in */
const BOARD_REACH = 9;
const STEP = 1 / 120;
const version = `${__APP_VERSION__} · ${__APP_COMMIT__ || 'ohne Commit'} · ${__APP_BUILT__}`;

// ---------- renderer, scene, camera ----------
const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance', logarithmicDepthBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, GRAPHICS[loadSettings().graphics].pixels));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
document.body.prepend(renderer.domElement);

const scene = new Scene();
// far plane: the sky sits at 60 km, and from high up the whole planet is in view (logarithmic depth)
const camera = new PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 200000);
scene.add(camera);
const root = new Group(); // the planet frame, moved so the eye sits at the origin
scene.add(root);

const sky = MIRA.sky;
// the sky dome (render/sky.ts) covers the background; black only shows if it is missing
scene.background = new Color(0x000000);
const fog = new Fog(sky.horizon, sky.fogNear, sky.fogFar);
scene.fog = fog;
const hemi = new HemisphereLight(sky.zenith, 0x6b5a45, LOOK.ambient);
const SUN_COLOR = new Color(0xfff1dc), SKY_LIGHT = new Color(sky.zenith), NIGHT_LIGHT = new Color(0x4a5c92);
const hazeTint = new Color(), hazeDir = new Vector3();
// under the sea (Phase 5b): the murk near the surface is teal, deep down blue; the light there is pale blue-green
const underTint = new Color(), UNDER_NEAR = new Color(0x3fa9ad), UNDER_DEEP = new Color(0x0a2f55), UNDER_LIGHT = new Color(0x9fe0e4);
/** the fish of Miras Meer (world/fish.ts): a school over a spot of the sea near the crash site, in Mira's frame */
let fish: FishSchool | null = null;
/** the light patches on the sea floor under the diver (render/caustics.ts) */
let caustics: Caustics | null = null;
scene.add(hemi);
const sun = new DirectionalLight(0xfff1dc, LOOK.sun);
setupShadow(sun, GRAPHICS[loadSettings().graphics].shadow);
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
/** the start place the player last went to (the start screen, the call for help); the crash site at first */
let startPlace: SiteData = startSite;

// the light at the start: afternoon at the crash site, from the side of the stele
const sunStart = startUp.clone().multiplyScalar(0.75).addScaledVector(toStele, 0.45).addScaledVector(side, -0.5).normalize();
// the home system around it: the sun in that direction, the other planets on their circles (data/system.ts)
const orbits = orbitFrame(HOME_SYSTEM, sunStart, side);
// day and night: the sky turns round an axis through Mira (universe/day.ts); &uhr=6.5 starts at that hour
const day = new Day(HOME_SYSTEM, startUp, side, sunStart);
if (query.has('uhr')) day.setHour(Number(query.get('uhr')));
/** the direction to the sun now (the same in every frame); follows the day */
const sunDir = day.sunDir.clone();
/** game time, seconds: moves the planets and Pip */
let gameTime = 0;
let skyView: Sky;

/** the functional modules that stand (Phase 6, systems/modules.ts): declared early, the bodies read them when built */
const modules = new Modules();

/** Mira and Pip, each with ground, terrain and everything on it */
let mira: Body;
let pip: Body;
/** Pip's circle round Mira; it grows with Mira's size */
const PIP_ORBIT = HOME_SYSTEM.bodies.find((x) => x.id === 'pip')!;
let pipSky = PIP_ORBIT;
/** how much of the sun Pip covers from Mira now (Plan 4.1), 0..1, and the scratch vector for Pip's place */
let eclipseNow = 0;
/** seconds of game time one press of Z passes in the landed ship (Plan 4.11) */
const SKIP_S = 60;
/** the sea's offset on Mira now (Plan 4.2), metres */
let tideNow = 0;
const pipNow = new Vector3();
/** how far the sun dims at full eclipse: Pip covers about two thirds of its disc from Mira, so the light goes down by this share of it */
const ECLIPSE_DIM = 0.7;
/** the body whose frame everything is computed in (TECHNICAL_ARCHITECTURE, 2.2): Mira, or Pip when the
 * ship is near it. Ship, walker, camera and finds are relative to its centre; the other body moves */
let body: Body;
let walker: Walker;
let ship: Ship;
let inShip = START_IN_SHIP;
/** getting in or out (ship/boarding.ts): an animation while the camera glides from the old view to the new one */
let boarding: Boarding | null = null;
/** the ground around the player is built: the game can be played (and measured) */
let ready = false;

/** the far planets with ground (Dorn, Esse, Glas): built when one comes within BUILD_AT of them, dropped again beyond DROP_AT */
const farBodies = new Map<string, Body>();
const BUILD_AT = 600_000, DROP_AT = 1_500_000;
/** every body that is built: Mira, Pip and the far planets met so far */
const allBodies = (): Body[] => [mira, pip, ...farBodies.values()];

/** where a body's centre is and how it moves, in Mira's frame */
function stateOf(b: Body, out: FrameState): FrameState {
  if (b === pip) {
    bodyPosition(pipSky, orbits, gameTime, out.pos);
    bodyVelocity(pipSky, orbits, gameTime, out.vel);
  } else if (b !== mira) {
    // a far planet on its circle, as the sky draws it (the day's turn included, which stops far from Mira)
    skyView.farState(b.planet.id, gameTime, out.pos, out.vel);
  } else {
    out.pos.set(0, 0, 0);
    out.vel.set(0, 0, 0);
  }
  return out;
}
const fsA: FrameState = { pos: new Vector3(), vel: new Vector3() }, fsB: FrameState = { pos: new Vector3(), vel: new Vector3() };
/** a body's centre in the frame now */
function centreOf(b: Body, out: Vector3): Vector3 {
  return out.copy(stateOf(b, fsA).pos).sub(stateOf(body, fsB).pos);
}

/** into another body's frame: ship, walker and camera keep where they are and how they move */
function setFrame(next: Body) {
  if (next === body) return;
  const from = stateOf(body, { pos: new Vector3(), vel: new Vector3() }), to = stateOf(next, { pos: new Vector3(), vel: new Vector3() });
  rebase(ship.pos, ship.vel, from, to);
  rebase(walker.pos, walker.vel, from, to);
  rebase(cam, null, from, to);
  // the landing automatic aims at a place on the old body
  ship.auto = null;
  ship.landing = false;
  body.setMoving([]);
  scanner.reset();
  markers.clear();
  body = next;
}

/** ?ufer (for testing the sea): the figure stands on land 25 m from the shore, facing the sea. The ship stays at
 * the crash site. Searches from the crash site in 16 directions, outwards, for the first point under the sea */
function shoreStart(): Walker | null {
  const sea = mira.planet.seaLevel;
  if (sea === null) return null;
  const R = mira.planet.radius, t2 = new Vector3().crossVectors(startUp, side);
  const d = new Vector3(), p = new Vector3(), facing = new Vector3();
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2;
    for (let r = 10; r <= 600; r += 5) {
      d.copy(startUp).addScaledVector(side, (Math.cos(a) * r) / R).addScaledVector(t2, (Math.sin(a) * r) / R).normalize();
      if (mira.walk.height(d) < sea + 0.5) {
        // 25 m back on land, looking at the shore
        p.copy(startUp).addScaledVector(side, (Math.cos(a) * (r - 25)) / R).addScaledVector(t2, (Math.sin(a) * (r - 25)) / R).normalize();
        facing.copy(d).sub(p);
        return newWalker(mira.walk, p, facing);
      }
    }
  }
  return null;
}

/** a start place's frame: its up, the ship's facing (the same way on every body) and the walker's facing; the crash
 * site's walker looks towards the stele, as it always has */
function placeFrame(s: SiteData) {
  const up = new Vector3(s.dir.x, s.dir.y, s.dir.z).normalize();
  const aim = startFacing(up);
  aim.addScaledVector(up, -aim.dot(up)).normalize();
  const facing = s === startSite ? toStele.clone() : aim.clone();
  return { up, aim, facing, sideward: new Vector3().crossVectors(facing, up) };
}

/** the walker stands at a start place on the body one is on: behind and beside the ship, so that it stands ahead
 * on the left, looking the way the place looks */
function placeWalker(s: SiteData) {
  const { up, facing, sideward } = placeFrame(s);
  const R = body.planet.radius;
  const dir = up.clone().addScaledVector(sideward, 7 / R).addScaledVector(facing, -14 / R).normalize();
  walker = (query.has('ufer') && s === startSite ? shoreStart() : null) ?? newWalker(body.walk, dir, facing);
}

/** the ship stands landed at a start place on the body one is on */
function placeShip(s: SiteData) {
  const { up, aim } = placeFrame(s);
  ship = newShip(shipWorld(), up, aim);
  wreckTimer = 0;
  shipModel.root.visible = true;
}

/** the start place of the body one is on: where a new ship stands after a crash */
function homeSpot(): SiteData {
  return START_PLACES.find((s) => s.body === body.planet.id) ?? startSite;
}

/** the body a start place lies on, built now if it is a far planet that is not there yet */
async function bodyFor(s: SiteData): Promise<Body | null> {
  if (s.body === 'mira') return mira;
  if (s.body === 'pip') return pip;
  if (!farBodies.has(s.body) && FAR.some((f) => f.id === s.body)) {
    const at = new Vector3();
    skyView.farState(s.body, gameTime, at, new Vector3());
    await buildFar(s.body, at.addScaledVector(new Vector3(s.dir.x, s.dir.y, s.dir.z), PLANETS[s.body].radius + 2));
  }
  return farBodies.get(s.body) ?? null;
}

/** the player goes to a start place: its body becomes the frame, the ship stands landed there and the walker
 * beside it. Used by the start screen and by the call for help. False if the body cannot be had. */
async function goTo(s: SiteData, home = true): Promise<boolean> {
  const b = await bodyFor(s);
  if (!b) return false;
  if (home) startPlace = s;
  setFrame(b);
  placeShip(s);
  placeWalker(s);
  shipCam.reset();
  const at = inShip ? shipPoint(ship, 0, CENTRE_Y, 0, new Vector3()) : eyePos(walker, new Vector3());
  await b.prebuild(at);
  // a later choice of place sets ready itself
  if (startPlace === s) ready = true;
  return true;
}

/** after a crash: the explosion, and a few seconds later a new ship at the crash site */
let explosion: Explosion | null = null;
let wreckTimer = 0;
let shake = 0;
function boom() {
  explosion?.dispose();
  explosion = new Explosion(shipPoint(ship, 0, CENTRE_Y, 0, new Vector3()), ship.vel, body.walk);
  root.add(explosion.root);
  ship.vel.set(0, 0, 0);
  shipModel.root.visible = false;
  sound.explode(atm);
  wreckTimer = 4;
  shake = 1;
}

/** the emergency call (N twice, GDD 7): ship and player back to the crash site, nothing is lost.
 * The picture fades to black, the jump happens, and the game goes on once the ground there stands. */
const fadeEl = document.getElementById('fade')!;
/** the words over the dark picture when the air is gone (drown) */
const drownEl = document.getElementById('drown')!;
let rescuing = false;
/** until when a second N makes the call (performance.now(), ms) */
let rescueAsk = 0;
async function rescue() {
  if (rescuing) return;
  rescuing = true;
  ready = false;
  viewing = null;
  fadeEl.classList.add('on');
  await new Promise((r) => setTimeout(r, 350));
  // a crash in progress ends here too: the new ship is the one at the start place; so does getting in or out
  boarding = null;
  scanner.reset();
  explosion?.dispose();
  explosion = null;
  shake = 0;
  // in the ship one stays in it (landed, ready to take off), on foot one stands beside it
  // a habitat on this body is the nearer place to wake up (GDD, section 8); otherwise the start place
  const hab = modules.all.find((m) => m.id === 'habitat' && m.body === body.planet.id);
  const home = hab ? habitatSite(hab, body.planet.radius) : startPlace;
  if (!(await goTo(home, !hab))) await goTo(startSite);
  fadeEl.classList.remove('on');
  rescuing = false;
  toast(`Notruf: zurück bei ${home.name}`);
}

/** the target picked with T or on the system map (an id from navTargets), or none */
let navTarget: string | null = null;
/** the far planets: on their circles, as the sky draws them (the day's turn included) */
const FAR = HOME_SYSTEM.bodies.filter((b) => b.parent === 'sun');
/** colours on the map; Mira is not in the sky's list */
const MIRA_COLOR = 0x6fbf73;

/** everything one can aim at: Mira, Pip and the far planets, centres and motion in the frame now */
function navTargets(): NavTarget[] {
  const k = mira.planet.radius / mira.planet.refRadius, air = mira.planet.sky.top * k;
  const here = stateOf(body, { pos: new Vector3(), vel: new Vector3() });
  const rel = (s: FrameState) => {
    s.pos.sub(here.pos);
    s.vel.sub(here.vel);
    return s;
  };
  const m = rel(stateOf(mira, { pos: new Vector3(), vel: new Vector3() })), p = rel(stateOf(pip, { pos: new Vector3(), vel: new Vector3() }));
  const list: NavTarget[] = [
    // just over Mira's air: further out the ship would stop still in Pip's frame (Pip orbits close to it)
    { id: 'mira', name: 'Mira', kind: 'planet', radius: mira.planet.radius, pos: m.pos, vel: m.vel, stop: mira.planet.radius + air + EXPEDITION.spaceClear, landable: true },
    { id: 'pip', name: 'Pip', kind: 'moon', radius: pip.planet.radius, pos: p.pos, vel: p.vel, stop: pip.planet.radius + EXPEDITION.spaceClear * 2, landable: true },
  ];
  for (const b of FAR) {
    const s = { pos: new Vector3(), vel: new Vector3() };
    if (!skyView.farState(b.id, gameTime, s.pos, s.vel)) continue;
    rel(s);
    // the pulse stops just over the air (over the ground where there is none), in the planet's frame from there on
    const pl = PLANETS[b.id];
    list.push({ id: b.id, name: b.name, kind: 'planet', radius: b.radius, pos: s.pos, vel: s.vel, stop: b.radius + (pl.airless ? 0 : pl.sky.top) + EXPEDITION.spaceClear, landable: true });
  }
  return list;
}

/** where space begins over the body one is at, and where the pulse drive can go (ship/flight.ts) */
function spaceInfo(targets = navTargets()): SpaceInfo {
  const k = mira.planet.radius / mira.planet.refRadius, air = mira.planet.sky.top * k;
  return {
    // where the air ends over the body one is at: over airless Pip a little above the ground
    ceiling: body === mira ? air : body.planet.airless ? EXPEDITION.spaceClear : body.planet.sky.top * (body.planet.radius / body.planet.refRadius),
    // every body moves in the frame one is in (all but its own), and the pulse keeps up with the target
    targets: targets.map((t) => ({ id: t.id, name: t.name, pos: t.pos, stop: t.stop, vel: t.vel })),
    selected: navTarget,
    drift: driftAt(targets, ship.pos, new Vector3()) ?? undefined,
  };
}

/** the ship may not fly into a far planet's disc: it is kept outside 1.6 radii, the part of its speed inwards taken away */
function keepOffFar(targets: NavTarget[]) {
  for (const t of targets) {
    if (t.landable) continue;
    const d = tmp.subVectors(ship.pos, t.pos), len = d.length(), min = t.radius * 1.6;
    if (len >= min || len < 1e-6) continue;
    d.divideScalar(len);
    ship.pos.copy(t.pos).addScaledVector(d, min);
    const into = ship.vel.clone().sub(t.vel).dot(d);
    if (into < 0) ship.vel.addScaledVector(d, -into);
  }
}

/** the world as the ship sees it: trees and rocks, not its own hull */
function shipWorld() {
  return { ...body.walk, colliders: body.fixedColliders };
}

/** builds Mira at a size (the first time, and when another size is chosen) and Pip once */
async function buildBody(radius: number) {
  // on Mira the player is put back where they were on the new size; on Pip nothing changes for them
  const onMira = !mira || body === mira;
  const keep = walker && onMira ? walker.pos.clone().normalize() : null;
  const fwd = walker?.fwd.clone();
  const keepShip = ship && onMira ? { dir: ship.pos.clone().normalize(), fwd: new Vector3(0, 0, 1).applyQuaternion(ship.q) } : null;
  ready = false;
  // getting in or out stops where it is: the places it went between belong to the old size; so does a pulse
  boarding = null;
  scanner.reset();
  markers.clear();
  mira?.dispose();
  const b = (mira = new Body({ ...MIRA, radius }, MIRA_SITES, MIRA_FINDS, TERRAIN_WORKERS));
  keepDeposits(mira);
  mira.setModules(modules.on('mira'));
  revealKnown();
  mira.terrain.morphing = morphOn;
  root.add(mira.group);
  fish?.mesh.removeFromParent();
  fish = buildSchool();
  caustics?.dispose();
  caustics = mira.planet.seaLevel === null ? null : new Caustics(mira.planet.radius, mira.planet.seaLevel, mira.ground.height);
  if (caustics) mira.group.add(caustics.mesh);
  if (onMira) body = mira;
  // sky and Pip's circle belong to this size of Mira: the circle grows with the planet
  skyView?.dispose();
  skyView = new Sky(HOME_SYSTEM, mira.planet, orbits, sunStart);
  skyView.setSpin(day.spin);
  scene.add(skyView.group);
  root.add(skyView.rim);
  pipSky = { ...PIP_ORBIT, orbit: PIP_ORBIT.orbit * (radius / MIRA.refRadius) };
  if (!pip) {
    pip = new Body(PIP, SITES.pip ?? [], [], TERRAIN_WORKERS);
    pip.terrain.morphing = morphOn;
    root.add(pip.group);
  }
  if (onMira) {
    if (keep) walker = newWalker(mira.walk, keep, fwd);
    else placeWalker(startPlace.body === 'mira' ? startPlace : startSite);
    // a new size puts the ship down where it was, landed
    if (keepShip) ship = newShip(shipWorld(), keepShip.dir, keepShip.fwd);
    else placeShip(startPlace.body === 'mira' ? startPlace : startSite);
    shipCam.reset();
  }
  // the body one is on in full, the other as seen from here
  const at = inShip ? shipPoint(ship, 0, CENTRE_Y, 0, new Vector3()) : eyePos(walker, new Vector3());
  const other = body === mira ? pip : mira;
  await Promise.all([body.prebuild(at), other.prebuild(at.clone().sub(centreOf(other, new Vector3())))]);
  // a newer size may have been chosen meanwhile
  if (b !== mira) return;
  placeBodies();
  await warmUp();
  if (b === mira) ready = true;
}

/** each body's group at its centre in the frame now, and the atmosphere's rim round Mira */
function placeBodies() {
  for (const b of allBodies()) centreOf(b, b.group.position);
  skyView.rim.position.copy(mira.group.position);
}

/** a far planet is built when one comes within BUILD_AT of it (its ground then streams in as one gets near) and
 * dropped when one is far from it again; one that is not built yet is only a disc in the sky */
const building = new Set<string>();
async function buildFar(id: string, camHome: Vector3) {
  building.add(id);
  const b = new Body(PLANETS[id], SITES[id] ?? [], PLANET_FINDS[id] ?? [], TERRAIN_WORKERS);
  b.terrain.morphing = morphOn;
  b.setModules(modules.on(id));
  b.group.visible = false;
  root.add(b.group);
  farBodies.set(id, b);
  const s = stateOf(b, { pos: new Vector3(), vel: new Vector3() });
  await b.prebuild(camHome.clone().sub(s.pos));
  building.delete(id);
}
function manageFar() {
  const here = stateOf(body, fsA).pos.add(cam), s = { pos: new Vector3(), vel: new Vector3() };
  for (const f of FAR) {
    if (!skyView.farState(f.id, gameTime, s.pos, s.vel)) continue;
    const d = s.pos.distanceTo(here), have = farBodies.get(f.id);
    if (!have && d < BUILD_AT && !building.has(f.id)) void buildFar(f.id, here);
    else if (have && have.built && d > DROP_AT && have !== body) {
      have.dispose();
      farBodies.delete(f.id);
    }
  }
}

/** builds the shaders of everything in the scene now, hidden or out of view too (the engine flames, the
 * stars, Pip), so that nothing stalls for 50 to 150 ms when it first shows up. Building them is not enough:
 * the browser finishes a program only when it is first drawn. So after compileAsync one object of each
 * material is drawn once, visible and not culled, everything else hidden; the frame is never shown. */
async function warmUp() {
  await renderer.compileAsync(scene, camera);
  const saved: [Object3D, boolean, boolean][] = [];
  const keep = (o: Object3D) => saved.push([o, o.visible, o.frustumCulled]);
  const seen = new Set<string>();
  const show = new Set<Object3D>();
  scene.traverse((o) => {
    const mat = (o as Mesh).material;
    if (!mat) return;
    keep(o);
    o.visible = false;
    // one object per material, and per kind of drawing (instanced or not), as that makes another program
    const key = (Array.isArray(mat) ? mat : [mat]).map((m) => m.uuid).join() + ((o as InstancedMesh).isInstancedMesh ? 'i' : '');
    if (seen.has(key)) return;
    seen.add(key);
    show.add(o);
  });
  // an instanced mesh with no instances yet (forest trees, palms and glow plants far from the crash site) is
  // not drawn at all, and its program would only be finished when the first one comes into view, in flight
  const emptied: InstancedMesh[] = [];
  for (const o of show) {
    const im = o as InstancedMesh;
    if (im.isInstancedMesh && im.count === 0) {
      im.count = 1;
      emptied.push(im);
    }
    o.visible = true;
    o.frustumCulled = false;
    // its groups have to be visible too
    for (let a = o.parent; a; a = a.parent) {
      if (!a.visible) {
        keep(a);
        a.visible = true;
      }
    }
  }
  renderer.render(scene, camera);
  for (const im of emptied) im.count = 0;
  // back as it was (the first entry of an object holds its own state)
  for (let i = saved.length - 1; i >= 0; i--) {
    const [o, visible, culled] = saved[i];
    o.visible = visible;
    o.frustumCulled = culled;
  }
}
const shipModel = new ShipModel();
root.add(shipModel.root);
const marker = new LandingMarker();
root.add(marker.mesh);
const shipCam = new ShipCamera();
// (the sound is made before the body: a crash needs it)
const sound = new Sound();

// ---------- scanner and codex (phase 1b): systems that talk over the bus ----------
const bus = newBus();
const scanner = new Scanner(bus, () => body.finds.visibleTargets());
const codex = new Codex(bus);
/** a shared place (the address in the link) being looked at: nothing is analysed, photographed or saved */
let viewing: Address | null = null;
/** the address the page was opened with, to be shown once the ground stands (entered in the loop) */
let pendingView: Address | null = parseAddress(location.hash);
// the codex of the last visit comes back; every new entry is saved (src/save/store.ts)
void loadCodex().then((d) => {
  if (d) codex.restore(d);
  revealKnown();
});
// a player who only looks at a shared place (viewing) changes nothing that is saved
// Brummel's hints (Plan 4.10): a change in the open questions is progress, and starts the clock again
const hints = new HintClock();
let openSeen = 0;
// the same for the ship's goal, the engine (systems/goal.ts): progress (a mined piece) starts its clock again
const goalHints = new HintClock();
let goalSeen = '';
codex.onChange = () => {
  if (codex.openQuestions().length !== openSeen) {
    openSeen = codex.openQuestions().length;
    hints.reset(performance.now());
  }
  if (!viewing) void saveCodex(codex.snapshot());
};
// the inventory (Phase 5): what the tool has mined, saved the same way; a shared place changes nothing
const inventory = new Inventory();
void loadInventory().then((d) => d && inventory.restore(d));
inventory.onChange = () => {
  if (!viewing) void saveInventory(inventory.snapshot());
  if (menu.open && menu.tab === 'forschung') stationView.render();
  if (menu.open && menu.tab === 'inventar') inventoryView.render();
  if (menu.open && menu.tab === 'codex') codexView.render();
};
// the empty deposits (Phase 5): saved when one is mined out, and counted down by the wall clock, so they regrow
// while the game is closed. Set again whenever Mira is made anew (its size changes).
let depositsSaved: Record<string, number> = {};
void loadDeposits().then((d) => {
  if (!d) return;
  depositsSaved = d.ready ?? {};
  if (mira) mira.deposits.restoreReady(depositsSaved, Date.now());
});
function keepDeposits(b: Body) {
  b.deposits.restoreReady(depositsSaved, Date.now());
  b.deposits.onMined = () => {
    if (viewing) return;
    depositsSaved = b.deposits.readyTimes(Date.now());
    void saveDeposits({ saveVersion: 1, ready: depositsSaved });
  };
}
// the research station's blueprints (Phase 5): built ones change the ship and the scanner
const research = new Research();
research.known = (entry) => codex.knows(entry);
research.given = MODUS_GIVEN[loadSettings().modus];
/** what the built blueprints change: the scanner's reach (the ship's repair is checked where it starts) */
function applyResearch() {
  scanner.range = research.has('scanner-reichweite') ? SCAN.range * 1.5 : SCAN.range;
}
void loadResearch().then((d) => {
  if (!d) return;
  research.restore(d);
  applyResearch();
});
research.onChange = () => {
  applyResearch();
  if (!viewing) void saveResearch(research.snapshot());
  if (menu.open && menu.tab === 'codex') codexView.render();
};
/** the signal receiver (Phase 6, systems/signal.ts): the dial, kept while the game runs; the best source it hears */
const receiver = new Receiver();
let rxBest: { id: string; level: number; loud: number } | null = null;
/** the receiver's line in the ship's HUD, while there is a signal to hear on this body */
function receiverLine(): string {
  if (!inShip || !audible(body).length) return '';
  const bars = Math.round((rxBest?.loud ?? 0) * 5);
  return `<div class="dim">Empfänger · Frequenz ${receiver.dial.toFixed(0)} · Signal ${'▮'.repeat(bars)}${'▯'.repeat(5 - bars)}</div>`;
}
/** a signal the codex knows is no secret any more: its find stands out on every visit */
function revealKnown() {
  for (const b of [mira, pip, ...farBodies.values()]) {
    for (const sig of b?.finds.signals ?? []) if (codex.knows(sig.entry)) b.finds.reveal(sig.id);
  }
  for (const m of MILESTONES) if (research.has(m)) revealGated(m);
}
/** the field echoes its order: the crystals glow one after another in the order they must ring (Plan 4.9) */
function echoField() {
  const b = body;
  RESONANZ.reihe.forEach((k, i) => setTimeout(() => { if (body === b && !research.has(RESONANZ.milestone)) b.puzzles.ring(k); }, i * RESONANZ.echo * 1000));
}
/** a puzzle's milestone shows the finds it gates (Phase 6), on every body */
function revealGated(milestone: string) {
  for (const b of [mira, pip, ...farBodies.values()]) for (const id of b?.finds.gatedBy(milestone) ?? []) b.finds.reveal(id);
}
/** the signals the receiver can hear on this body now: hidden, and their milestone (if any) stands */
const audible = (b: Body) => b.finds.signals.filter((sig) => b.finds.isHidden(sig.id) && (!sig.needs || research.has(sig.needs)));
/** the puzzles' hints, once each (Phase 6) */
let obsHinted = false, ruinHinted = false, wegHinted = false, warmHinted = false;
/** the telescope in the ship (Plan 5.10): the view narrows to this field of view while its key is held */
const FERNROHR = { fov: 12 };
/** the singing in the deep (Plan 5.10, systems/singing.ts) */
const singing = new Singing();
/** whether the ship stood on the ground last frame (a change shakes the ground, Plan 5.4) */
let shipWasLanded = true;
/** the resonance field on Glas (Phase 6, systems/resonance.ts): the order of the rings, and its hint once */
const resonance = new Resonance(RESONANZ.reihe, RESONANZ.window);
let fieldHinted = false;
/** a crystal of the field rings: the order goes on, starts again, or is done (the field answers once) */
function ringField(k: number) {
  body.puzzles.ring(k);
  const r = resonance.ring(k);
  if (r === 'fertig') {
    research.unlock(RESONANZ.milestone);
    body.puzzles.solve();
    const centre = new Vector3();
    for (const c of body.puzzles.crystals) centre.add(c.spot.dir);
    codex.learn(RESONANZ.id, { place: addressOf(body.planet.id, centre.normalize()), date: new Date().toISOString().slice(0, 10) });
    revealGated(RESONANZ.milestone);
    toast(RESONANZ.geloest, 'found', 6000);
    sound.tone('insight');
  } else if (r === 'falsch') {
    sound.tone('warn');
    if (!fieldHinted) {
      fieldHinted = true;
      toast(RESONANZ.hinweis, 'info', 7000);
    }
  } else sound.tone('info');
}
/** the modules (Phase 6): the list is saved, and each body gets the ones on it */
function applyModules() {
  for (const b of [mira, pip, ...farBodies.values()]) b?.setModules(modules.on(b.planet.id));
}
modules.onChange = () => {
  applyModules();
  if (!viewing) void saveModules(modules.snapshot());
};
void loadModules().then((d) => {
  if (d) modules.restore(d);
  applyModules();
});
// what the planet map may show (Plan 2.1): the ground seen and the deposits found, saved a moment after a change
const mapKnow = new MapKnowledge();
let mapSaveAt = 0;
mapKnow.onChange = () => {
  if (!mapSaveAt) mapSaveAt = performance.now() + 2000;
};
void loadMapKnow().then((d) => {
  mapKnow.restore(d);
  // deposits mined in an older save count as found
  for (const id of Object.keys(depositsSaved)) mapKnow.find(id);
});
/** the landing platform as a place to arrive at (GDD, section 8): the ship and the walker stand beside it, on its flat ground */
function platformSite(m: PlacedModule, radius: number): SiteData {
  return { id: 'landeplattform', name: moduleData('landeplattform')!.name, body: m.body, kind: 'start', dir: respawnDir(m.dir, radius), flatRadius: 10, blend: 20 };
}
/** the system map's fast trip to the landing platform (Phase 7): the screen goes dark, the ship and the walker are
 * there at once, nothing is lost. The start place stays where it is. */
let fastTripping = false;
async function fastTravel() {
  const m = modules.all.find((x) => x.id === 'landeplattform');
  if (!m || fastTripping || rescuing) return;
  menu.close();
  fastTripping = true;
  ready = false;
  viewing = null;
  fadeEl.classList.add('on');
  await new Promise((r) => setTimeout(r, 350));
  boarding = null;
  scanner.reset();
  explosion?.dispose();
  explosion = null;
  shake = 0;
  const ok = await goTo(platformSite(m, PLANETS[m.body].radius), false);
  if (!ok) toast('Die Landeplattform ist nicht erreichbar');
  ready = true;
  fadeEl.classList.remove('on');
  fastTripping = false;
  if (ok) toast(`${moduleData('landeplattform')!.name}: angekommen`, 'found');
}
/** a habitat as a place to wake up: the walker and the ship stand a few metres from it, on its flat ground */
function habitatSite(m: PlacedModule, radius: number): SiteData {
  return { id: 'habitat', name: moduleData('habitat')!.name, body: m.body, kind: 'start', dir: respawnDir(m.dir, radius), flatRadius: 10, blend: 20 };
}
/** a unit direction from a point of the planet's frame */
const unitDir = (v: Vector3): Dir => {
  const l = v.length();
  return { x: v.x / l, y: v.y / l, z: v.z / l };
};
/** P: places the next module the research station has built, six metres ahead on flat ground (GDD, section 8) */
function placeModule() {
  const next = MODULES.find((m) => research.has(m.id) && !modules.has(m.id));
  if (!next) return toast('Kein Modul bereit: Baupläne gibt es an der Forschungsstation im Schiff');
  if (inShip) return toast('Module stellt man zu Fuß auf den Boden');
  const dir = unitDir(walker.pos.clone().addScaledVector(walker.fwd, 6));
  const r = body.planet.radius;
  if (next.id === 'landeplattform' && body.planet.id !== 'glas') return toast('Die Landeplattform steht auf Glas');
  if (!flatEnough((d) => body.walk.height(d), dir, r, body.planet.seaLevel)) return toast('Hier ist der Boden zu steil oder nass für ein Modul');
  if (!clearOf(modules.all, body.planet.id, dir, r)) return toast('Hier steht schon ein Modul: ein Stück weiter gehen');
  if (next.needs && !labPowered(modules.all, { id: next.id, body: body.planet.id, dir }, r)) {
    return toast(`Das ${next.name} braucht eine Energieanlage in der Nähe`);
  }
  if (modules.place(next.id, research.has(next.id), body.planet.id, dir)) toast(`${next.name} steht`, 'found');
}
/** the lab's hint: entering the reach of a powered lab shows the open question once */
let labHint = false;

/** the inventory on screen (K) */
const inventoryView = new InventoryView(inventory, () => codex.known.slice().reverse().map((id) => codex.title(id)));
const stationView = new StationView(research, inventory, (id) => {
  const b = blueprint(id);
  if (!b) return;
  if (research.build(id, inventory)) {
    stationView.say(moduleData(id) ? `${b.name} gebaut. Mit P auf flachem Boden aufstellen.` : `${b.name} gebaut.`);
    toast(`${b.name} gebaut`, 'found');
    note(BRUMMEL.gebaut, 'info', 4000);
  } else stationView.say('Dafür fehlen noch Mineralien oder Kristalle.');
});
/** the reactive plant that turns to the cave (src/world/reactive.ts) */
/** the air under water (systems/breath.ts); empty, the swimmer comes up at the nearest shore */
const breath = new Breath();
/** the heat shield on Dorn by day (systems/hazard.ts, data/hazards.ts); empty, the walker wakes at the ship */
const heat = new Shield(HAZARDS.heat.seconds, HAZARDS.heat.refill);
const heatGauge = new HeatGauge(document.body);
let heatWarned = false;
/** the cold on Glas (data/hazards.ts): its own shield, drawn on the same gauge, the same wake-up at the ship */
const cold = new Shield(HAZARDS.cold.seconds, HAZARDS.cold.refill);
let coldWarned = false;
/** the countdown of the air in the middle of the screen (ui/air.ts) */
const airGauge = new AirGauge(document.body);
/** the whole second the air last sounded a tick at (below 5 s) */
let airTick = -1;
/** the head is under the surface: the feet are more than 1.2 m under it (the head is about 1.7 m above the feet) */
const headUnder = (pos: Vector3) => body.walk.seaLevel !== null && body.walk.radius + body.walk.seaLevel - pos.length() > 1.2;
/**
 * the nearest land from a point at sea, searched outwards in 24 directions over the ground: the shore point three
 * metres inland, and the way back out to sea as the facing. Null when no land is within 900 m.
 */
function nearestShore(from: Vector3): { pos: Vector3; facing: Vector3 } | null {
  const sea = body.planet.seaLevel;
  if (sea === null) return null;
  const R = body.planet.radius;
  const up = from.clone().normalize();
  const t1 = new Vector3().crossVectors(up, Math.abs(up.x) < 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)).normalize();
  const t2 = new Vector3().crossVectors(up, t1);
  const d = new Vector3();
  let best: { r: number; a: number } | null = null;
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2;
    for (let r = 10; r <= 900 && (!best || r < best.r); r += 10) {
      d.copy(up).addScaledVector(t1, (Math.cos(a) * r) / R).addScaledVector(t2, (Math.sin(a) * r) / R).normalize();
      if (body.walk.height(d) >= sea + 0.5) {
        best = { r, a };
        break;
      }
    }
  }
  if (!best) return null;
  const inland = best.r + 3;
  const pos = up.clone().addScaledVector(t1, (Math.cos(best.a) * inland) / R).addScaledVector(t2, (Math.sin(best.a) * inland) / R).normalize();
  return { pos, facing: from.clone().sub(pos) };
}
/** the swimmer is put on the nearest shore, looking out to sea; false when no land is near */
function surfaceAtShore(): boolean {
  const shore = nearestShore(walker.pos);
  if (!shore) return false;
  walker = newWalker(body.walk, shore.pos, shore.facing);
  return true;
}
/** the air is gone under water: the picture goes dark with the words, the swimmer wakes on the nearest shore, and
 * the air is full again. Nothing is lost (GDD). Without land near, the swimmer stays and gets half the air. */
async function drown() {
  if (rescuing) return;
  rescuing = true;
  ready = false;
  airGauge.update(false, 0, breath.max);
  drownEl.textContent = 'Die Luft ist aus';
  drownEl.classList.add('on');
  fadeEl.classList.add('on');
  sound.tone('warn');
  await new Promise((r) => setTimeout(r, 1800));
  const landed = surfaceAtShore();
  breath.air = landed ? breath.max : breath.max / 2;
  drownEl.textContent = landed ? 'Am Ufer wieder aufgewacht' : 'Kein Ufer in der Nähe: Sie schwimmen weiter';
  await new Promise((r) => setTimeout(r, 1400));
  drownEl.classList.remove('on');
  fadeEl.classList.remove('on');
  await new Promise((r) => setTimeout(r, 350));
  ready = true;
  rescuing = false;
  toast(landed ? `Ohne Tauchgerät reicht die Luft nur ${BREATH.base} s. Tauchgerät I und II verlängern sie` : 'Schwimmen Sie zurück zum Ufer', 'info', 4500);
}
/** a sandstorm blows now where the player is (Dorn only, on the game's clock) */
const dustStorm = () => body.planet.id === HAZARDS.storm.planet
  && inStorm(gameTime, HAZARDS.storm.period, HAZARDS.storm.lasts);
/** how much the storm is in the picture, 0..1, eased so the fog closes and opens smoothly */
let stormAmt = 0;
let stormWarned = false;
/** the heat has run the walker's shield down on Dorn: the picture goes dark, the walker wakes at the ship (rescue, as
 * after the emergency call). The shield is full again there. Nothing is lost. */
async function heatStroke(by: 'heat' | 'cold' = 'heat') {
  if (rescuing) return;
  rescuing = true;
  ready = false;
  drownEl.textContent = by === 'cold' ? 'Die Kälte ist zu viel' : 'Die Hitze ist zu viel';
  drownEl.classList.add('on');
  fadeEl.classList.add('on');
  sound.tone('warn');
  await new Promise((r) => setTimeout(r, 1800));
  drownEl.classList.remove('on');
  if (by === 'cold') {
    cold.reset();
    coldWarned = false;
  } else {
    heat.reset();
    heatWarned = false;
  }
  rescuing = false;
  await rescue();
  toast(by === 'cold'
    ? `Die Kälte hat Sie zurück zu ${startPlace.name} gebracht. Das Heizsystem hält sie fern`
    : `Die Hitze hat Sie zurück zu ${startPlace.name} gebracht. Hitzeschutz I hält sie fern`, 'info', 4500);
}
const onPlantSignal = (id: string) => {
  void id;
  toast('Eine Pflanze dreht ihre Blätter, als zeige sie auf etwas im Gelände', 'found', 4000);
};
/** what the ship says when it should start but its engine is broken */
const BROKEN = BRUMMEL.triebwerk;
/** one unit of a resource taken from a deposit (or not, when the inventory has no room for it) */
function gain(id: ResourceId) {
  const n = DEPOSIT_YIELD[id];
  inventory.add(id, n);
  toast(`+${n} ${resource(id).name} · ${inventory.count(id)} im Inventar`, 'found');
}
/** the inventory in one line for the HUD */
const inventoryLine = () => [inventory.hasTool() ? 'Werkzeug' : null, ...RESOURCES.map((r) => `${r.plural} ${inventory.count(r.id)}`)].filter(Boolean).join(' · ');
/** the jetpack's tank as five bars, full to empty (the walker's fuel, in seconds of burst) */
const tankLine = () => {
  const n = Math.round((walker.fuel / WALK.jetFuel) * 5);
  return `${'▮'.repeat(n)}${'▯'.repeat(5 - n)}`;
};
/** the ship's goal in one HUD line while the engine is missing (systems/goal.ts). "Auftrag", not "Ziel": that is the navigation target */
const goalLine = () => {
  const g = shipGoal(research, inventory);
  return g ? `<div class="dim">Auftrag: ${g.title} · ${g.progress}</div>` : '';
};
const codexView = new CodexView(codex, () => shipGoal(research, inventory));
const markers = new ScanMarkers(document.body);
// the target on screen (T) and the system map (M)
const navMarkers = new NavMarkers(document.body);
const sysMap = new SystemMap(orbits);
/** the planet map (M on a planet, ui/planetmap.ts) */
const planetMap = new PlanetMap();
/** the menu (TAB, K, M, O): its tabs are the codex, the planet map, the system map and the inventory (ui/menu.ts).
 * While it is open the game takes no keys but the menu's own */
const helpView = new HelpView(() => keymap);
/** the game tab (pause): Weiter, Neu beginnen, the start place, the settings and the keys. The settings and the start
 * place are the start screen's own elements; they move here once the game has started (mountGamePage) */
const gamePage = document.createElement('div');
gamePage.id = 'spiel';
gamePage.innerHTML = `<div data-home><h2>Spiel pausiert</h2>
  <div class="btns"><button type="button" class="btn primary" id="spiel-weiter">Weiter</button><button type="button" class="btn" id="spiel-neu">Neu beginnen</button></div>
  <div id="spiel-slot"></div>
  <p class="note">F2 öffnet das Debug-Panel. Esc pausiert das Spiel und öffnet diesen Reiter.</p></div>`;
// the way to the games overview: one button, written once in the start screen (index.html)
const allGames = document.querySelector('#start .all-games')!;
gamePage.querySelector('#spiel-slot')!.before(allGames.cloneNode(true));
helpView.el.prepend(allGames.cloneNode(true));
const menu = new Menu(document.body, { codex: codexView.el, planet: planetMap.el, system: sysMap.el, inventar: inventoryView.el, forschung: stationView.el, hilfe: helpView.el, spiel: gamePage });
menu.available = (t) => (t !== 'planet' || planetFrame() !== null) && (t !== 'forschung' || stationUsable());
menu.onShow = (t) => {
  if (t === 'codex') {
    codex.unread = false;
    codexView.render();
  } else if (t === 'inventar') inventoryView.render();
  else if (t === 'forschung') stationView.render();
  else if (t === 'hilfe') helpView.refresh();
  // the game tab pauses the game (the world stands still, no sound); every other tab lets it run
  syncRunning();
};
// the menu gives the mouse back: the lock goes while it is open, and the game takes it again when it closes
menu.onOpenChange = (open) => {
  if (open) {
    resumed = false;
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
  } else if (running && !document.pointerLockElement && !resumed) {
    renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
  }
};
// on the pages the mouse is a pointer: the system map picks with a click (the planet map handles its own pointer)
sysMap.canvas.addEventListener('mousemove', (e) => sysMap.aim(e.offsetX, e.offsetY));
sysMap.canvas.addEventListener('click', () => pickHovered());
/** the body under the system map's pointer (or the platform) becomes the target */
function pickHovered() {
  if (!sysMap.hover) return;
  if (sysMap.hover === PLATFORM_ID) void fastTravel();
  else pickTarget(sysMap.hover);
}
/** the start site's frame of the body underfoot, or null when the body has no start site */
/** the research station answers only in the ship, when it is landed (its tab in the menu) */
function stationUsable(): boolean {
  return inShip && ship.mode === 'landed' && !boarding;
}
function planetFrame(): PlaneFrame | null {
  const f = frameOf(body.planet, SITES[body.planet.id] ?? []);
  return f ? { up: f.up, east: f.east, north: f.north } : null;
}
/** where the tool's beam starts: in the right hand, a little below the eye and ahead of it */
const toolTmp = new Vector3(), toolRight = new Vector3();
function toolPoint(eye: Vector3, fwd: Vector3): Vector3 {
  const up = toolTmp.copy(eye).normalize();
  toolRight.crossVectors(fwd, up).normalize();
  return new Vector3().copy(eye).addScaledVector(fwd, 0.7).addScaledVector(up, -0.25).addScaledVector(toolRight, 0.3);
}
/** the point the idle tool's beam-direction aims at, DEPOSIT.reach ahead of the eye */
const aimPoint = new Vector3(), mouthTmp = new Vector3();
/** the colour of a deposit on the map, by its resource */
const DEPOSIT_COLOR: Record<string, string> = { mineral: '#9bd3ff', bio: '#7fff9a', kristall: '#ff9af0' };
/** the start site's frame of the body underfoot, kept while the body and its size stay the same */
let frameCache: { key: string; f: PlaneFrame | null } | null = null;
/** a position (planet frame) as a point of the planet map, metres from the start site; null on a body without one */
function mapPointOf(pos: Vector3): Point | null {
  const key = `${body.planet.id}:${body.planet.radius}`;
  if (!frameCache || frameCache.key !== key) frameCache = { key, f: planetFrame() };
  return frameCache.f ? planeOf(frameCache.f, tmpMap.copy(pos).normalize(), body.planet.radius) : null;
}
const tmpMap = new Vector3();
/** how far the player sees the ground for the map: on foot the scan's reach, from the ship more the higher it flies */
function sightRadius(pos: Vector3): number {
  if (!inShip) return SCAN.range;
  const up = tmpMap.copy(pos).normalize();
  const alt = pos.length() - body.planet.radius - body.ground.height(up);
  return SCAN.range + Math.max(0, Math.min(240, alt));
}
let seeTimer = 0;
/** every frame: the ground round the player is seen (a few times a second is enough) */
function seeAround(dt: number) {
  seeTimer -= dt;
  if (seeTimer > 0 || viewing) return;
  seeTimer = 0.25;
  const pos = inShip ? ship.pos : walker.pos;
  if (pos.length() - body.planet.radius > 800) return;
  const pt = mapPointOf(pos);
  if (pt) mapKnow.see(body.planet.id, pt.x, pt.y, sightRadius(pos));
}
/** the eight directions of the compass, from north clockwise */
const COMPASS = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
/** what the planet map shows: the start site, what was seen (sites, cave), the deposits found, the finds the codex knows, the player */
function planetView(frame: PlaneFrame): MapView {
  const id = body.planet.id, R = body.planet.radius;
  const marks: MapMark[] = [];
  for (const s of SITES[id] ?? []) {
    const at = planeOf(frame, new Vector3(s.dir.x, s.dir.y, s.dir.z).normalize(), R);
    if (s.kind !== 'start' && !mapKnow.hasSeen(id, at.x, at.y)) continue;
    marks.push({ kind: s.kind === 'start' ? 'start' : 'site', name: s.name, at, color: s.kind === 'start' ? '#ffd166' : '#e8f7ff' });
  }
  for (const d of [...MIRA_DEPOSITS, ...GLAS_DEPOSITS].filter((x) => x.body === id && mapKnow.knows(x.id))) {
    marks.push({ kind: 'deposit', name: resource(d.resource).name, at: { x: d.east, y: d.north }, color: DEPOSIT_COLOR[d.resource] ?? '#9bd3ff' });
  }
  for (const c of id === 'mira' ? MIRA_CAVE : []) {
    if (mapKnow.hasSeen(id, c.east, c.north)) marks.push({ kind: 'cave', name: 'Höhle', at: { x: c.east, y: c.north }, color: '#c08a5a' });
  }
  for (const f of [...MIRA_FINDS, ...(PLANET_FINDS[id] ?? [])]) {
    if (f.body !== id || !codex.knows(f.entry)) continue;
    marks.push({ kind: 'find', name: codex.title(f.entry), at: planeOf(frame, new Vector3(f.dir.x, f.dir.y, f.dir.z).normalize(), R), color: '#ff9ad5' });
  }
  const at = planeOf(frame, (inShip ? ship.pos : walker.pos).clone().normalize(), R);
  const look = inShip ? null : { x: walker.fwd.dot(frame.east), y: walker.fwd.dot(frame.north) };
  return {
    key: `${id}:${R}`, radius: R, half: MAPKNOW.half, seaLevel: body.planet.seaLevel ?? -1e9,
    height: (p) => body.ground.height(dirOf(frame, p, R)),
    marks, player: { at, look },
    fog: { side: MapKnowledge.side, seen: (i, j) => mapKnow.cellSeen(id, i, j) },
  };
}
/** the names of the deposits a scanner station marks (data/deposits) */
const DEPOSIT_NAMES = new Map([...MIRA_DEPOSITS, ...GLAS_DEPOSITS].map((d) => [d.id, resource(d.resource).name]));
const findEntry = new Map([...MIRA_FINDS, ...Object.values(PLANET_FINDS).flat()].map((f) => [f.id, f.entry]));
/** what a scan mark says: the kind while unknown, the name once in the codex */
function markLabel(find: string) {
  const dep = DEPOSIT_NAMES.get(find);
  // the mark says what to do next: a deposit is mined with B, an unknown find analysed with E
  if (dep) return { text: `${dep} · B abbauen`, known: true };
  if (find.startsWith('tier:')) {
    const c = body.creatures.list.find((x) => x.data.id === find.slice(5));
    return { text: c ? `Tier · ${CREATURE_NAMES[c.data.kind]}` : 'Tier', known: true };
  }
  if (find.startsWith('pflanze:')) {
    const pl = body.reactive.list.find((x) => x.data.id === find.slice(8));
    return { text: pl ? `Pflanze · ${PLANT_NAMES[pl.data.kind]}` : 'Pflanze', known: true };
  }
  const e = codex.entry(findEntry.get(find) ?? '');
  if (!e) return { text: 'Unbekannt', known: false };
  return codex.knows(e.id) ? { text: codex.title(e.id), known: true } : { text: `Unbekannt · ${CATEGORY_LABEL[e.category]} · E analysieren`, known: false };
}
bus.on('scan:pulse', ({ origin }) => {
  sound.pulse();
  // the reactive plants near the pulse answer (src/world/reactive.ts)
  body.reactive.ping(origin, inShip);
  // the resonance field on Glas (systems/resonance.ts): a pulse close to a crystal rings it, until the field has answered
  if (body.planet.id === RESONANZ.body && !research.has(RESONANZ.milestone)) {
    const k = body.puzzles.nearCrystal(origin);
    if (k !== null) ringField(k);
    // Plan 4.9: standing by the field, a pulse lets it echo its order, so the order can be read from the world
    else if (body.puzzles.crystals.some((c) => c.spot.pos.distanceTo(origin) < RESONANZ.echoReach)) echoField();
  }
  // the pulse lights the ground in its reach for the map
  const o = viewing ? null : mapPointOf(origin);
  if (o) mapKnow.see(body.planet.id, o.x, o.y, scanner.range);
  // the machine and a powered scanner station hear the pulse beyond its reach: the kind and rough direction of the
  // nearest deposit, never its place (Plan 2.3). The station reaches 500 m, the machine 400 m beyond the scanner
  const station = !inShip && scannerCovers(modules.all, body.planet.id, unitDir(origin), body.planet.radius);
  const machine = research.has('maschine');
  if ((machine || station) && o) {
    const reach = station ? 500 : 400;
    let best: { name: string; d: number; x: number; y: number } | null = null;
    for (const d of body.deposits.list) {
      if (d.locked) continue;
      const dist = d.pos.distanceTo(origin);
      if (dist <= scanner.range || dist > reach || mapKnow.knows(d.data.id) || (best && best.d < dist)) continue;
      const p = mapPointOf(d.pos);
      if (p) best = { name: resource(d.data.resource).name, d: dist, x: p.x - o.x, y: p.y - o.y };
    }
    if (best) {
      const k = Math.round((Math.atan2(best.x, best.y) / (Math.PI / 4) + 8)) % 8;
      toast(`${station ? 'Die Scannerstation hört' : 'Die Maschine hört'} ${best.name} im ${COMPASS[k]}`, 'info', 3500);
    }
  }
});
// the ring passes deposits, animals and plants: they answer with a mark; a deposit is found for the map
bus.on('scan:ring', ({ origin, from, to }) => {
  const now = performance.now() / 1000;
  const passed = (p: Vector3) => {
    const d = p.distanceTo(origin);
    return d >= from && d < to;
  };
  for (const d of body.deposits.list) {
    if (d.locked || !passed(d.pos)) continue;
    markers.mark(d.data.id, d.pos, now);
    sound.chime([523.3], 0.35, 0.8);
    if (!viewing) mapKnow.find(d.data.id);
  }
  for (const c of body.creatures.list) if (passed(c.pos)) markers.mark(`tier:${c.data.id}`, c.pos, now);
  for (const pl of body.reactive.list) if (passed(pl.spot.pos)) markers.mark(`pflanze:${pl.data.id}`, pl.spot.pos, now);
});
bus.on('scan:hit', ({ target, dist }) => {
  body.finds.flash(target);
  markers.mark(target.find, target.pos, performance.now() / 1000);
  // farther away a little quieter; a vein's clusters louder and higher the nearer they are to where it leads
  const near = 1 - (0.6 * dist) / scanner.range;
  if (target.shape === 'stele') sound.chime([110, 165, 220], near, 2.4);
  else if (target.shape === 'marker') sound.chime([220, 277.2, 329.6, 440], near * 1.2, 3.2);
  else sound.chime([440 * 2 ** target.voice], near * (0.25 + 0.75 * target.voice), 1.1);
});
bus.on('codex:entry', ({ entry }) => {
  hints.reset(performance.now());
  note(`Neu im Codex: ${entry.name} · TAB`, 'found');
  // a fragment of the signal: Brummel comments, a little more willfully each time (Plan 5.9)
  if (entry.id.startsWith('signalfragment')) {
    note(fragmentLine(codex.known.filter((id) => id.startsWith('signalfragment')).length), 'info', 6000);
  }
  if (menu.open && menu.tab === 'codex') codexView.render();
});
bus.on('codex:insight', ({ insight }) => {
  hints.reset(performance.now());
  note(`Erkenntnis: ${insight.title} · TAB`, 'insight', 4500);
  // the veins light up in a wave towards where they lead
  body.finds.celebrate();
  if (menu.open && menu.tab === 'codex') codexView.render();
});
const settings = loadSettings();
// automated checks always run on the size from the GDD, whatever was chosen in this browser
void buildBody(AUTOSTART ? MIRA.radius : settings.radius);

const avatar = new Avatar();
root.add(avatar.root);
const views = new Views();
/** ?view=first|second starts in that view (for automated screenshots) */
const startView = query.get('view');
if (startView === 'first' || startView === 'second') views.view = startView;

// ---------- input, pause and start screen ----------
const keymap = new Keymap(settings.keys);
const input = new Input(renderer.domElement, keymap);
const startEl = document.getElementById('start')!;
const hud = document.getElementById('hud')!;
document.getElementById('version')!.textContent = version;
document.getElementById('start-version')!.textContent = `Version ${version} · Generator v${GENERATOR_VERSION}`;
const look = { sensitivity: 0.0022 };

let running = AUTOSTART;
let started = AUTOSTART;
/** the game runs without the mouse lock, after Esc closed the menu (see resumeGame) */
let resumed = false;
startEl.classList.toggle('hidden', running);
hud.classList.toggle('hidden', !running);

// ---------- settings on the start screen (it is also the pause screen); sound starts with the first click (browser rule) ----------
const settingsEl = document.getElementById('settings')!;
const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const soundBox = el<HTMLInputElement>('opt-sound'), musicBox = el<HTMLInputElement>('opt-music');
const soundVol = el<HTMLInputElement>('vol-sound'), musicVol = el<HTMLInputElement>('vol-music');
const soundOut = el<HTMLOutputElement>('vol-sound-out'), musicOut = el<HTMLOutputElement>('vol-music-out');
const fpsBox = el<HTMLInputElement>('opt-fps'), horizonBox = el<HTMLInputElement>('opt-horizon');
const radiusSel = el<HTMLSelectElement>('opt-radius');
const graphicsSel = el<HTMLSelectElement>('opt-graphics');
const fpsEl = document.getElementById('fps')!;
for (const r of RADII) radiusSel.add(new Option(`${(r / 1000).toLocaleString('de-DE')} km${r === MIRA.radius ? ' (GDD)' : ''}`, String(r)));

/** the graphics level (Phase 6): the pixels of the picture and the size of the sun's shadow map, at once */
function applyGraphics() {
  const g = GRAPHICS[settings.graphics];
  renderer.setPixelRatio(Math.min(devicePixelRatio, g.pixels));
  renderer.setSize(innerWidth, innerHeight);
  resizeShadow(sun, g.shadow);
}

/** the controls show the settings, the sound follows them */
function showSettings() {
  soundBox.checked = settings.sound;
  musicBox.checked = settings.music;
  soundVol.value = String(Math.round(settings.soundVolume * 100));
  musicVol.value = String(Math.round(settings.musicVolume * 100));
  soundOut.textContent = `${soundVol.value} %`;
  musicOut.textContent = `${musicVol.value} %`;
  soundVol.disabled = !settings.sound;
  musicVol.disabled = !settings.music;
  fpsBox.checked = settings.fps;
  horizonBox.checked = settings.horizon;
  radiusSel.value = String(mira?.planet.radius ?? settings.radius);
  graphicsSel.value = settings.graphics;
  fpsEl.classList.toggle('hidden', !settings.fps);
  sound.configure(settings.sound, settings.music, settings.soundVolume, settings.musicVolume);
}
function changed() {
  saveSettings(settings);
  showSettings();
}
graphicsSel.addEventListener('change', () => {
  settings.graphics = graphicsSel.value as Graphics;
  applyGraphics();
  changed();
});
// a click in the settings must not start the game; it may start the sound (it is a user gesture)
settingsEl.addEventListener('click', (e) => e.stopPropagation());
settingsEl.addEventListener('pointerdown', () => sound.init());
soundBox.addEventListener('change', () => { settings.sound = soundBox.checked; changed(); });
musicBox.addEventListener('change', () => { settings.music = musicBox.checked; changed(); });
soundVol.addEventListener('input', () => { settings.soundVolume = Number(soundVol.value) / 100; changed(); });
musicVol.addEventListener('input', () => { settings.musicVolume = Number(musicVol.value) / 100; changed(); });
fpsBox.addEventListener('change', () => { settings.fps = fpsBox.checked; changed(); });
horizonBox.addEventListener('change', () => { settings.horizon = horizonBox.checked; changed(); });
radiusSel.addEventListener('change', () => {
  settings.radius = Number(radiusSel.value);
  // first the new body (it is set at once, the ground follows), so that the list shows the new size
  void buildBody(settings.radius);
  changed();
});
showSettings();
initGuide();
// the key list (core/keys.ts): a change is saved with the settings, and the controls show the new keys
new KeySettings(el('keys'), keymap, () => {
  settings.keys = keymap.changed();
  saveSettings(settings);
});

// the links on the start screen (back to the game collection, legal notice) must not start the game
for (const a of startEl.querySelectorAll('a')) a.addEventListener('click', (e) => e.stopPropagation());

// the places to start at, on their own page of the start screen: one button per place, under its body's name. A click
// takes one there at once and brings the main view back; the call for help brings one back to the place picked last
const bodyNames = new Map(Object.values(PLANETS).map((p) => [p.id, p.name] as const));
// the way to play (Gestrandet or Freiflug): a choice of two buttons on the start screen; it takes effect at once
// (the engine is repaired in Freiflug, or broken again in Gestrandet) and is kept in the settings
const modusEl = el<HTMLDivElement>('modus');
const modusBtns = modusEl.querySelectorAll<HTMLButtonElement>('[data-modus]');
function showModus() {
  for (const b of modusBtns) {
    const on = b.dataset.modus === settings.modus;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', String(on));
  }
  el('modus-text').textContent = MODI[settings.modus].text;
}
for (const b of modusBtns) {
  b.addEventListener('click', (e) => {
    e.stopPropagation(); // a click here must not start the game (the card's click does that)
    settings.modus = b.dataset.modus as Modus;
    saveSettings(settings);
    research.given = MODUS_GIVEN[settings.modus];
    showModus();
  });
}
showModus();
const spotsEl = el<HTMLDivElement>('spots'), whereEl = el<HTMLElement>('start-where');
const placesEl = el<HTMLDivElement>('orte');
/** the page of the places replaces the main view of the start screen */
function openPlaces() {
  homeOfPlaces().hidden = true;
  placesEl.hidden = false;
}
function closePlaces() {
  placesEl.hidden = true;
  homeOfPlaces().hidden = false;
}
/** the main view the page of the places replaces: the game tab's once the places are there, else the start screen's */
function homeOfPlaces(): HTMLElement {
  return document.querySelector<HTMLElement>(gamePage.contains(placesEl) ? '#spiel [data-home]' : '#start-main')!;
}
el<HTMLButtonElement>('open-orte').addEventListener('click', (e) => {
  e.stopPropagation();
  openPlaces();
});
el<HTMLButtonElement>('close-orte').addEventListener('click', (e) => {
  e.stopPropagation();
  closePlaces();
});
const spotBtns = new Map<SiteData, HTMLButtonElement>();
for (const id of Object.keys(PLANETS)) {
  const here = START_PLACES.filter((s) => s.body === id);
  if (!here.length) continue;
  const head = document.createElement('h3');
  head.textContent = bodyNames.get(id) ?? id;
  const row = document.createElement('div');
  row.className = 'row';
  for (const s of here) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn spot';
    btn.textContent = s.name;
    btn.addEventListener('click', () => void pickStart(s));
    row.append(btn);
    spotBtns.set(s, btn);
  }
  spotsEl.append(head, row);
}
// a click on a place must not start the game (the card's click does that)
placesEl.addEventListener('click', (e) => e.stopPropagation());
let spotBusy = false;
async function pickStart(s: SiteData) {
  if (spotBusy) return;
  spotBusy = true;
  try {
    if (await goTo(s)) {
      showWhere();
      closePlaces();
    }
  } finally {
    spotBusy = false;
  }
}
/** shows the place one is at, on the start screen; the page of the places marks it too */
function showWhere() {
  for (const [s, btn] of spotBtns) {
    btn.classList.toggle('on', s === startPlace);
    btn.setAttribute('aria-pressed', String(s === startPlace));
  }
  whereEl.textContent = `${startPlace.name} · ${bodyNames.get(startPlace.body) ?? startPlace.body}`;
}
showWhere();
startEl.addEventListener('click', () => {
  sound.init();
  renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
});
// the Start button is the card's click (it bubbles up to startEl above), so it needs no handler of its own
/** the first start of a game (Startsequenz, Phase 5): Brummel greets and explains the controls, once */
const BEGUN_KEY = 'frontier.begonnen';
function startSequence() {
  try {
    if (localStorage.getItem(BEGUN_KEY)) return;
    localStorage.setItem(BEGUN_KEY, '1');
  } catch {
    return; // no storage (private window): the greeting is skipped, the game goes on
  }
  note(settings.modus === 'freiflug' ? BRUMMEL.begruessungFreiflug : BRUMMEL.begruessung, 'info', 6000);
  note(BRUMMEL.steuerung, 'info', 7000);
}
/** Neu beginnen (Hauptmenü): the save game is deleted after a question, and the page starts again */
async function newGame() {
  if (!confirm('Den Spielstand löschen und neu beginnen? Codex, Inventar und Forschung gehen verloren.')) return;
  await clearSave();
  try {
    localStorage.removeItem(BEGUN_KEY);
  } catch {
    // nothing to remove
  }
  location.reload();
}
document.getElementById('new-game')!.addEventListener('click', (e) => {
  e.stopPropagation();
  void newGame();
});
renderer.domElement.addEventListener('click', () => {
  sound.init();
  if (!document.pointerLockElement && !menu.open) renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
});
/** Esc closes the menu on any tab; the game runs on without the mouse lock. No lock is asked for here: the browser
 * refuses a request made from the Esc key (no click behind it), and the pause would come back. A click takes the lock. */
function resumeGame() {
  resumed = true;
  menu.close();
  syncRunning();
}
// Esc always ends the pointer lock and cannot be caught, so the pause follows the lock
/** whether the game runs: while the mouse is locked, or while a tab of the menu but the game tab is open (the mouse is free there) */
function syncRunning() {
  const locked = document.pointerLockElement === renderer.domElement;
  running = locked || AUTOSTART || resumed || (menu.open && menu.tab !== 'spiel');
  sound.setPaused(!running);
  // the start screen shows only before the first start; the pause is the menu's game tab
  startEl.classList.toggle('hidden', running || started);
  hud.classList.toggle('hidden', !running);
}
/** the settings and the start place move from the start screen into the game tab, once */
let gameMounted = false;
function mountGamePage() {
  if (gameMounted) return;
  gameMounted = true;
  const slot = document.getElementById('spiel-slot')!;
  const where = startEl.querySelector('.where')!;
  slot.append(el('modus'), where, el('settings'), startEl.querySelector('.set-keys')!);
  gamePage.append(el('orte'));
  // the places replace the main view of the tab, as they replaced the start screen's
  closePlaces();
}
/** the lock came, went or was refused: the game runs while it is held, or while a tab but the game tab is open; with
 * no lock after the first start (Esc, a refused request) the game tab opens: that is the pause */
const lockChanged = () => {
  const locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    resumed = false;
    if (!started) startSequence();
    started = true;
    mountGamePage();
    // a control on the start screen keeps the focus otherwise, and the game's keys would change it
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (menu.open && menu.tab === 'spiel') menu.close();
  }
  syncRunning();
  if (!locked && started && !menu.open) {
    menu.show('spiel');
    return;
  }
  // back to the start screen's main view the next time it shows
  if (running) {
    closeGuide();
    closePlaces();
  }
};
if (started) mountGamePage(); // ?autostart skips the start screen
document.getElementById('spiel-weiter')!.addEventListener('click', () => {
  sound.init();
  menu.close();
  renderer.domElement.requestPointerLock()?.catch?.(() => undefined);
});
document.getElementById('spiel-neu')!.addEventListener('click', () => void newGame());
document.addEventListener('pointerlockchange', lockChanged);
// a request the browser refuses (no click behind it): the game pauses, the start screen shows
document.addEventListener('pointerlockerror', lockChanged);

// ---------- debug panel ----------
const debug = new DebugPanel(document.body);
debug.slider({ label: 'Gehen m/s', get: () => WALK.walk, set: (v) => (WALK.walk = v), min: 1, max: 10, step: 0.5 });
debug.slider({ label: 'Rennen m/s', get: () => WALK.run, set: (v) => (WALK.run = v), min: 2, max: 20, step: 0.5 });
debug.slider({ label: 'Sprung m/s', get: () => WALK.jump, set: (v) => (WALK.jump = v), min: 1, max: 12, step: 0.1 });
debug.slider({ label: 'Jetpack m/s²', get: () => WALK.jetAccel, set: (v) => (WALK.jetAccel = v), min: 0, max: 30, step: 0.5 });
debug.slider({ label: 'Jetpack s', get: () => WALK.jetFuel, set: (v) => (WALK.jetFuel = v), min: 0.2, max: 5, step: 0.1 });
debug.slider({ label: 'Schwerkraft', get: () => body.walk.g, set: (v) => (body.walk.g = v), min: 0.5, max: 20, step: 0.5 });
debug.slider({ label: 'Blickhöhe m', get: () => WALK.eye, set: (v) => (WALK.eye = v), min: 0.5, max: 3, step: 0.05 });
debug.slider({ label: 'Uhrzeit', get: () => day.hours, set: (v) => day.setHour(v), min: 0, max: 24, step: 0.25 });
debug.slider({ label: 'Maus', get: () => look.sensitivity * 1000, set: (v) => (look.sensitivity = v / 1000), min: 0.5, max: 6, step: 0.1 });
debug.choice({
  label: 'Geomorphing',
  options: [{ label: 'an', value: 1 }, { label: 'aus', value: 0 }],
  get: () => (morphOn ? 1 : 0),
  set: (v) => {
    morphOn = v > 0;
    for (const b of allBodies()) b.terrain.morphing = morphOn;
  },
});
debug.slider({ label: 'Schiff max m/s', get: () => EXPEDITION.maxSpeed, set: (v) => (EXPEDITION.maxSpeed = v), min: 40, max: 400, step: 10 });
debug.slider({ label: 'Schweben bis m/s', get: () => EXPEDITION.hoverMax, set: (v) => (EXPEDITION.hoverMax = v), min: 5, max: 60, step: 1 });
debug.slider({ label: 'Beschleunigung', get: () => EXPEDITION.flightAccel, set: (v) => (EXPEDITION.flightAccel = v), min: 4, max: 60, step: 1 });
debug.slider({ label: 'Schweben Beschl.', get: () => EXPEDITION.hoverAccel, set: (v) => (EXPEDITION.hoverAccel = v), min: 2, max: 40, step: 1 });
debug.slider({ label: 'Drehrate rad/s', get: () => EXPEDITION.turnRate, set: (v) => (EXPEDITION.turnRate = v), min: 0.3, max: 4, step: 0.1 });
debug.slider({ label: 'Griff 1/s', get: () => EXPEDITION.grip, set: (v) => (EXPEDITION.grip = v), min: 0.3, max: 10, step: 0.1 });
debug.slider({ label: 'Steigen m/s', get: () => EXPEDITION.liftSpeed, set: (v) => (EXPEDITION.liftSpeed = v), min: 2, max: 40, step: 1 });
debug.slider({ label: 'Landehang °', get: () => EXPEDITION.landMaxSlope, set: (v) => (EXPEDITION.landMaxSlope = v), min: 5, max: 40, step: 1 });
debug.slider({ label: 'Raum max m/s', get: () => EXPEDITION.spaceMax, set: (v) => (EXPEDITION.spaceMax = v), min: 200, max: 5000, step: 100 });
debug.slider({ label: 'Boost ×', get: () => EXPEDITION.boost, set: (v) => (EXPEDITION.boost = v), min: 1, max: 3, step: 0.1 });
debug.slider({ label: 'Kamera m', get: () => shipCam.dist, set: (v) => (shipCam.dist = v), min: 10, max: 80, step: 1 });
debug.button('Zurück zum Startort', () => void rescue());

/** programs the renderer built after the game was ready. Building one can hold a frame 50 ms and more, so
 * warmUp should have built them all; one that shows up here says what it missed (where and which program) */
const newPrograms: { t: number; alt: number; body: string; name: string; key: string }[] = [];
let programsKnown = -1;
function noteNewPrograms(alt: number) {
  const progs = renderer.info.programs ?? [];
  if (!ready) {
    programsKnown = progs.length;
    return;
  }
  for (let i = Math.max(0, programsKnown); i < progs.length; i++) {
    const p = progs[i] as unknown as { name: string; cacheKey: string };
    const n = { t: +(performance.now() / 1000).toFixed(1), alt: Math.round(alt), body: body.planet.id, name: p.name, key: p.cacheKey };
    newPrograms.push(n);
    console.warn(`Neues Programm nach dem Start: ${n.name} (${n.body}, ${n.alt} m)`, n.key);
  }
  programsKnown = progs.length;
}

/** for automated checks (scripts/messung.mjs): when set, it fills in the ship's input before every physics
 * step, after the keyboard, as a pilot would (per step, so no press is lost in a frame without one) */
let drive: ((s: Ship, inp: ShipInput, dt: number) => void) | null = null;

// for automated checks with a headless browser (scripts/messung.mjs)
Object.assign(window, {
  frontier: {
    get walker() { return walker; },
    get ship() { return ship; },
    get inShip() { return inShip; },
    /** sea, forest and savanna around the listener (world/surroundings.ts) */
    get around() { return surroundings(); },
    get body() { return body; },
    /** 0 on the surface, 1 under the sea (the look and the sound follow it); the school of fish (world/fish.ts) */
    get under() { return underWater.value; },
    get fish() { return fish; },
    /** the air under water (systems/breath.ts); the tauch test keeps it full */
    get breath() { return breath; },
    get mira() { return mira; },
    /** direction to the sun (the same in every frame) */
    sun: sunDir,
    get pip() { return pip; },
    /** how much of the sun Pip covers from Mira now, 0..1 (Plan 4.1) */
    get eclipse() { return eclipseNow; },
    /** the bodies built so far, by id */
    bodies: () => Object.fromEntries(allBodies().map((b) => [b.planet.id, b])),
    /** a body's centre in the frame now (the body has to be built) */
    centre: (id: string) => centreOf(allBodies().find((b) => b.planet.id === id) ?? mira, new Vector3()),
    get ready() { return ready; },
    debug,
    codex,
    scanner,
    bus,
    /** the research station and the modules that stand (Phase 6): for the automatic checks */
    research,
    modules,
    inventory,
    receiver,
    day,
    get time() { return gameTime; },
    /** a start place by its id (automatic checks): the player goes there */
    goTo: (id: string) => goTo(START_PLACES.find((p) => p.id === id)!),
    get finds() { return body.finds; },
    /** the bodies one can aim at (T, map), and the target picked: an id or null */
    nav: () => navTargets(),
    get target() { return navTarget; },
    set target(id: string | null) { navTarget = id; },
    sysMap,
    planetMap,
    menu,
    set drive(f: typeof drive) { drive = f; },
    /** shader programs built after the warm-up: each one may stall a frame (scripts/messung.mjs counts them) */
    newPrograms,
  },
});

// ---------- messages, getting out ----------
const toastEl = document.getElementById('toast')!;
const prompt = document.getElementById('prompt')!;
let toastUntil = 0;
const RESCUE_ASK = 'Notruf? N noch einmal: Schiff und du zurück zur Absturzstelle';
/** the tone that goes with a message */
/** m/s, from a kilometre per second on in km/s */
const fmtSpeed = (v: number) => (v < 1000 ? `${v.toFixed(0)} m/s` : `${(v / 1000).toFixed(v < 10000 ? 2 : 1)} km/s`);
const TONE: Record<string, Tone> = {
  'Pulsantrieb: Ziel wählen (T, Karte M) oder vor die Nase nehmen': 'warn',
  'Zu schnell für die Landeautomatik (X bremst)': 'warn',
  Gelandet: 'land', 'Zu steil zum Landen': 'warn', 'Kein Landeplatz: Wasser': 'warn', 'Erst landen (G)': 'warn',
  'Landeautomatik: kein Landeplatz in der Nähe': 'warn', 'Schon gelandet': 'warn', [RESCUE_ASK]: 'warn',
  'Notruf: zurück an der Absturzstelle': 'land',
};
function toast(msg: string, tone?: Tone, ms = 2600) {
  if (msg === 'Bodenberührung') sound.thump(0.7);
  else if (msg === 'Absturz') boom();
  else sound.tone(tone ?? TONE[msg] ?? (msg.startsWith('Zum Landen') ? 'warn' : 'info'));
  toastEl.textContent = msg;
  toastEl.classList.remove('off');
  toastUntil = performance.now() + ms;
}
/** codex messages one after the other: a new entry and the insight it brings come in the same moment */
let noteFree = 0;
function note(msg: string, tone: Tone, ms = 3000) {
  const now = performance.now(), at = Math.max(now, noteFree);
  noteFree = at + ms * 0.7;
  setTimeout(() => toast(msg, tone, ms), at - now);
}

/** the camera after a crash: 32 m back along the way the ship came, 12 m up, looking at the place */
const wreckEye = new Vector3(), lookM = new Matrix4();
function wreckView(cam: Vector3, q: Quaternion) {
  const at = shipPoint(ship, 0, CENTRE_Y, 0, new Vector3());
  const up = at.clone().normalize();
  const back = ship.aim.clone().addScaledVector(up, -ship.aim.dot(up)).normalize().negate();
  wreckEye.copy(at).addScaledVector(back, 32).addScaledVector(up, 12);
  // keep the eye over the ground
  const dir = wreckEye.clone().normalize();
  const floor = body.walk.radius + Math.max(body.walk.height(dir), body.walk.seaLevel ?? -Infinity) + 4;
  if (wreckEye.length() < floor) wreckEye.copy(dir).multiplyScalar(floor);
  cam.copy(wreckEye);
  lookM.lookAt(wreckEye, at, up);
  q.setFromRotationMatrix(lookM);
}

const eye = new Vector3(), cam = new Vector3(), q = new Quaternion(), tmp = new Vector3();

const camFrom = new Vector3(), qFrom = new Quaternion(), camTo = new Vector3(), qTo = new Quaternion();
function startBoarding(kind: 'in' | 'out') {
  // the camera starts where the last frame had it
  camFrom.copy(cam);
  qFrom.copy(q);
  if (kind === 'in') {
    ship.aim.copy(walker.fwd);
    ship.aimPitch = 0;
    shipCam.reset();
  } else {
    // out beside the left wing, turned back to the ship to wave to it
    const at = shipPoint(ship, 9, 0, 1, new Vector3());
    walker = newWalker(body.walk, at.clone().normalize(), shipPoint(ship, 0, 0, 1.5, new Vector3()).sub(at));
    inShip = false;
  }
  boarding = new Boarding(kind, ship, walker);
}

function endBoarding(b: Boarding) {
  boarding = null;
  if (b.kind === 'in') {
    inShip = true;
    toast('Eingestiegen · G starten');
  }
}

/** a new target (T, the map), or none */
function pickTarget(id: string | null) {
  navTarget = id;
  const t = id ? navTargets().find((x) => x.id === id) : null;
  toast(t ? `Ziel: ${t.name}${t.landable ? '' : ' (noch nicht landbar)'}` : 'Kein Ziel');
}

/** what the system map shows: the bodies, the ship (or walker), all in Mira's frame without the day's turn, in
 * which the planets' circles stand still */
const unturn = new Quaternion();
function mapState(nav: NavTarget[]) {
  unturn.copy(day.spin).invert();
  const here = stateOf(body, { pos: new Vector3(), vel: new Vector3() }).pos;
  const who = inShip ? ship.pos : walker.pos, vel = inShip ? ship.vel : walker.vel;
  const bodies: MapBody[] = nav.map((t) => {
    const sky = HOME_SYSTEM.bodies.find((b) => b.id === t.id);
    const orbit = t.id === 'pip' ? pipSky.orbit : (sky?.orbit ?? 0);
    return {
      id: t.id, name: t.name, kind: t.kind, radius: t.radius, orbit, landable: t.landable,
      pos: t.pos.clone().add(here).applyQuaternion(unturn),
      color: sky?.color ?? MIRA_COLOR,
      dist: Math.max(0, surfaceDistance(t, who)),
      here: surfaceDistance(t, who) < t.radius * 0.5,
      eta: surfaceDistance(t, who) < t.radius * 0.5 ? null : eta(t, who, vel),
    };
  });
  const nose = inShip ? new Vector3(0, 0, 1).applyQuaternion(ship.q) : walker.fwd.clone();
  const plat = modules.all.find((x) => x.id === 'landeplattform');
  const platform = plat ? { name: `${moduleData('landeplattform')!.name} auf ${PLANETS[plat.body].name}` } : null;
  return { bodies, ship: who.clone().add(here).applyQuaternion(unturn), heading: nose.applyQuaternion(unturn), selected: navTarget, platform };
}

// ---------- photos and shared places ----------
/** R was pressed: the picture is taken with the frame, of the known find nearest the middle of the view */
let snapRequest = false;
const RATING = ['verwackelt: weit weg oder schief', 'brauchbar', 'gelungen'];

/** the picture of the view as a small JPEG, for the codex */
function shot(): string {
  const src = renderer.domElement;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = Math.round((320 * src.height) / src.width);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

/** the picture with the frame's view: a known find in view is photographed and its entry gets the photo */
function takePhoto(eye: Vector3, fwd: Vector3) {
  // Plan 3.4: a close look does both at once. An unknown find within 5 m in the frame is analysed and photographed
  const close = inView(body.finds.visibleTargets(), (e) => !codex.knows(e), eye, fwd);
  if (close && close.dist < 5) {
    const t = close.target;
    codex.learn(t.entry, { place: addressOf(t.body, t.pos.clone().normalize()), date: new Date().toISOString().slice(0, 10) });
    const r = rate(close.dist, close.angle);
    if (codex.photo(t.entry, shot(), r)) toast(`${codex.title(t.entry)}: analysiert und fotografiert (${RATING[r]})`, r === 2 ? 'found' : 'info');
    return;
  }
  const hit = inView(body.finds.visibleTargets(), (e) => codex.knows(e), eye, fwd);
  if (!hit) {
    toast('Nichts Bekanntes im Bild: Ziel im Codex anvisieren');
    return;
  }
  const r = rate(hit.dist, hit.angle);
  const name = codex.title(hit.target.entry);
  if (codex.photo(hit.target.entry, shot(), r)) toast(`Foto von ${name}: ${RATING[r]}`, r === 2 ? 'found' : 'info');
  else toast(`Von ${name} gibt es schon ein besseres Foto`);
}

/** a shared place: the body at that spot, the walker standing on it; the save game does not change */
async function enterViewer(a: Address) {
  // an address from an older generator names another place now (Plan 1.12): say so instead of showing a wrong one
  if (a.version !== GENERATOR_VERSION) {
    toast(`Dieser Ort stammt aus einer älteren Welt (Generator v${a.version}), hier gibt es ihn nicht mehr`, 'info', 6000);
    return;
  }
  const dir = directionOf(a);
  const id = a.body;
  let b: Body | undefined = id === 'mira' ? mira : id === 'pip' ? pip : farBodies.get(id);
  if (!b && FAR.some((f) => f.id === id)) {
    const at = new Vector3();
    skyView.farState(id, gameTime, at, new Vector3());
    await buildFar(id, at.addScaledVector(new Vector3(dir.x, dir.y, dir.z), PLANETS[id].radius + 2));
    b = farBodies.get(id);
  }
  if (!b) {
    toast('Diesen Ort gibt es hier nicht');
    return;
  }
  setFrame(b);
  inShip = false;
  const up = new Vector3(dir.x, dir.y, dir.z);
  const east = new Vector3(0, 1, 0).cross(up);
  if (east.lengthSq() < 1e-6) east.set(1, 0, 0).cross(up);
  east.normalize();
  walker = newWalker(b.walk, dir, east);
  viewing = a;
  toast('Betrachter-Modus: Dieser Ort wird nur gezeigt, nichts wird gespeichert', 'info', 4000);
}

// the compass (HUD, top right): north is the game's north (side, the day's), the marker the crash site; the
// distance is the way over the ground. Shown on Mira only
const compassEl = document.getElementById('compass')!;
const compassN = document.getElementById('cpN')!, compassS = document.getElementById('cpS')!, compassD = document.getElementById('cpD')!;
const cpUp = new Vector3(), cpFwd = new Vector3(), cpRight = new Vector3(), cpT = new Vector3();
function updateCompass(pos: Vector3, nose: Vector3, onMira: boolean) {
  compassEl.classList.toggle('hidden', !onMira);
  if (!onMira) return;
  cpUp.copy(pos).normalize();
  cpFwd.copy(nose).addScaledVector(cpUp, -nose.dot(cpUp)).normalize();
  cpRight.crossVectors(cpFwd, cpUp);
  // clockwise from straight ahead, in degrees, to a direction on the ground
  const bearing = (dir: Vector3) => {
    cpT.copy(dir).addScaledVector(cpUp, -dir.dot(cpUp));
    return (Math.atan2(cpT.dot(cpRight), cpT.dot(cpFwd)) * 180) / Math.PI;
  };
  compassN.style.transform = `rotate(${bearing(side).toFixed(1)}deg)`;
  compassS.style.transform = `rotate(${bearing(startUp).toFixed(1)}deg)`;
  const away = Math.acos(Math.min(1, cpUp.dot(startUp))) * mira.planet.radius;
  compassD.textContent = away < 1000 ? `Absturzstelle ${Math.round(away)} m` : `Absturzstelle ${(away / 1000).toFixed(1)} km`;
}

/** the school of fish over a spot of the sea near the crash site (none when Mira has no sea or no spot is found) */
function buildSchool(): FishSchool | null {
  const p = mira.planet;
  if (p.seaLevel === null) return null;
  const spot = findSchoolSpot(mira.ground.height, p.seaLevel, p.radius, startSite.dir);
  if (!spot) return null;
  const school = new FishSchool(spot, p.radius, mira.ground.height(spot), p.seaLevel);
  mira.group.add(school.mesh);
  return school;
}

// ---------- loop ----------

const crosshair = document.getElementById('crosshair')!;
const horizon = new Horizon(document.body);
let last = performance.now();
let acc = 0;
let stride = 0;
/** sea, forest and savanna around the listener, and the ground under the feet, for the sounds */
let around: Surroundings | null = null;
const surroundings = () => (around?.ground === mira.ground ? around : (around = new Surroundings(mira.planet, mira.ground)));
/** how much air is around the camera: 1 on the ground, 0 in space */
let atm = 1;
let wasSpace = false;
const seatQ = new Quaternion();
/** when the frame rate in the corner is written next (performance.now(), ms) */
let fpsNext = 0;
/** the find aimed at and the step of the analysis last ticked */
let aimed: ReturnType<Scanner['aim']> = null;
let tickStep = 0;
/** a day on the planets with plain air, seconds of game time */
const LOCAL_DAY = 1500;
const localSpin = new Quaternion();
/** the stars on a planet of its own: turned like its sun (the axis of Mira's day, the planet's own pace) */
const starSpin = new Quaternion();
const earDir = new Vector3();
const localSky: LocalSky = { up: new Vector3(), horizon: new Color(), zenith: new Color(), atm: 1, stars: 0 };
const fwdTmp = new Vector3(), qInv = new Quaternion(), shadowGround = new Vector3(), viewDir = new Vector3();
/** single presses and mouse movement wait here for the next physics step: a frame shorter than one step
 * (120 Hz screens, a short frame after a long one) runs no step, and they would be lost at its end */
/** on foot: -1 turns left, +1 right, from A and D or the arrow keys (per frame) */
let turnAxis = 0;
const pend = { land: false, autoLand: false, yaw: 0, pitch: 0 };

function frame(now: number) {
  const ms = now - last;
  last = now;
  const dt = Math.min(0.1, ms / 1000); // a tab in the background must not cause a huge jump
  const t0 = performance.now();

  if (input.hitKey('F2')) debug.toggle();
  // H: the artificial horizon in the ship on or off (remembered)
  if (running && inShip && input.hit('horizont')) {
    settings.horizon = !settings.horizon;
    changed();
    toast(settings.horizon ? 'Künstlicher Horizont an' : 'Künstlicher Horizont aus');
  }
  // Z in the landed ship: a minute of game time passes, the sun and the moons with it (Plan 4.11; the Dorn shadow waits less)
  if (running && inShip && ship.mode === 'landed' && input.hit('vorspulen')) {
    gameTime += SKIP_S;
    day.advance(SKIP_S, ship.pos.clone().normalize());
    toast(`Eine Minute vergeht. Es ist ${Math.floor(day.hours)} Uhr ${String(Math.floor((day.hours % 1) * 60)).padStart(2, '0')}`, 'info', 2500);
  }
  // N twice: the emergency call; the first press only asks
  if (running && ready && !boarding && input.hit('notruf')) {
    if (now < rescueAsk) {
      rescueAsk = 0;
      void rescue();
    } else {
      rescueAsk = now + 4000;
      toast(RESCUE_ASK);
    }
  }
  // the menu: TAB the codex, K the inventory, M the planet map (in space the system map), O the system map from anywhere.
  // A key shows its tab, the key of the open tab closes the menu, another key switches the tab. ← → (A D) and 1 to 4
  // switch the tab inside, Esc closes; while a text field has the keys (renaming an entry), the menu keeps out of the way
  if ((running || menu.open) && started && !menu.typing()) {
    const canOpen = ready && !boarding;
    const show = (t: MenuTab) => {
      if (menu.open || canOpen) menu.toggle(t);
    };
    if (input.hit('kodex')) show('codex');
    if (input.hit('inventar')) show('inventar');
    if (input.hit('karte')) {
      if (menu.open && (menu.tab === 'planet' || menu.tab === 'system')) menu.close();
      else if (menu.open || canOpen) menu.show(planetFrame() ? 'planet' : 'system');
    }
    if (input.hit('system')) show('system');
    // I: the research station, a tab of the menu; it is in the ship and works when the ship is landed
    if (input.hit('station') && (menu.open || (canOpen && inShip))) {
      if (stationUsable() || (menu.open && menu.tab === 'forschung')) menu.toggle('forschung');
      else toast(BRUMMEL.nichtGelandet);
    }
    if (menu.open) {
      if (input.hit('links')) menu.step(-1);
      if (input.hit('rechts')) menu.step(1);
      MENU_TABS.forEach((t, i) => {
        if (input.hitKey(`Digit${i + 1}`)) menu.show(t.id);
      });
      // Esc toggles the menu: it closes on every tab, the pause included, and the game runs on without the mouse lock
      if (input.hitKey('Escape')) resumeGame();
    } else if (resumed && started && input.hitKey('Escape')) {
      // the game runs without the lock after Esc: Esc opens the pause again
      menu.show('spiel');
    }
  }
  const control = running && ready && !boarding && !menu.open;
  const m = input.mouse();
  if (menu.open) {
    if (menu.tab === 'system' && input.hit('zurueck')) sysMap.step(1);
    if (menu.tab === 'system' && input.hit('vor')) sysMap.step(-1);
    if (menu.tab === 'system' && input.hit('ziel')) pickHovered();
  }
  if (menu.open) m.dx = m.dy = 0;
  // T: aim at the body in front of the view; again, or with none in front, the next one (nearest first), then none
  if (control && input.hit('ziel')) {
    const all = navTargets(), view = fwdTmp.set(0, 0, -1).applyQuaternion(q);
    // the body one is at is no target: its mark would sit under one's feet
    const here = (t: NavTarget) => surfaceDistance(t, cam) < t.radius * 0.5;
    const at = aimedTarget(all, cam, view, 0.12, here);
    pickTarget(at && at.id !== navTarget ? at.id : (nextTarget(all, cam, navTarget, here)?.id ?? null));
  }
  // F: a scan pulse, on foot from the feet, in the ship from under it
  // while a sandstorm blows on Dorn the scanner gives no answer (data/hazards.ts)
  if (control && input.hit('scan') && ship.mode !== 'wrecked') {
    if (dustStorm()) toast('Der Sandsturm stört den Scanner. Gleich ist die Sicht wieder frei', 'info', 3000);
    else scanner.fire(inShip ? ship.pos : walker.pos);
  }
  if (running && ready) {
    scanner.update(dt);
    body.deposits.update(dt);
    // the thief's hoard shows once its insight is drawn (Plan 5.11)
    body.deposits.gate(codex.insights.map((i) => i.id));
    // Brummel's hints after a while without progress (Plan 4.10)
    const open = codex.openQuestions();
    const step = hints.tick(performance.now(), open.length > 0 && !viewing);
    if (step) {
      const q = open[0];
      note(hintText(step, q.place, q.insight.needs.map((n) => codex.title(n)), !!q.insight.guess), 'info', 6000);
    }
    // and Brummel's hints for the engine while it is missing and no question is open
    const goal = shipGoal(research, inventory);
    const goalKey = goal ? goal.progress : '';
    if (goalKey !== goalSeen) {
      goalSeen = goalKey;
      goalHints.reset(performance.now());
    }
    const goalStep = goalHints.tick(performance.now(), !!goal && open.length === 0 && !viewing);
    if (goalStep && goal) note(goalHintText(goalStep, goal.short), 'info', 6000);
    // the path on Mira (Plan 3.5): its stones show in the low sun once the codex has drawn the gate
    if (body.weg && body.weg.update(sunDir, codex.insights.some((i) => i.id === MIRA_WEG.gate), MIRA_WEG.window) && !wegHinted) {
      wegHinted = true;
      toast(BRUMMEL.weg, 'info', 6000);
    }
    seeAround(dt);
    if (mapSaveAt && performance.now() > mapSaveAt) {
      mapSaveAt = 0;
      if (!viewing) void saveMapKnow(mapKnow.snapshot());
    }
    body.reactive.onSignal = onPlantSignal;
    // a landing or take-off shakes the ground near the ship: the frost blooms answer (Plan 5.4)
    const landed = ship.mode === 'landed';
    if (landed !== shipWasLanded) {
      shipWasLanded = landed;
      body.reactive.shake(ship.pos);
    }
    // the desert flowers open in Dorn's sun (Plan 5.4): the walker's ground is in the sun
    const warmHere = !inShip && body.planet.id === HAZARDS.heat.planet && sunDir.dot(walker.pos.clone().normalize()) > HAZARDS.heat.sunFrom;
    body.reactive.update(dt, walker.pos, warmHere);
    body.puzzles.update(dt);
    resonance.update(dt);
    // Pip in front of the sun, seen from Mira (Plan 4.1): the share of the sun it covers; the animals rest meanwhile
    bodyPosition(pipSky, orbits, gameTime, pipNow);
    eclipseNow = body === mira ? eclipseShare(pipNow, orbits.sun, pipSky.radius, HOME_SYSTEM.sun.radius) : 0;
    // the tide on Mira (Plan 4.2): the sea rises and falls; the walker swims and lands by the level it has now
    tideNow = tideAt(gameTime, MIRA_TIDE.amplitude, MIRA_TIDE.period);
    mira.setTide(tideNow);
    body.creatures.update(dt, walker.pos, ship.pos, ship.mode === 'landed', eclipseNow);
    breath.max = breathCapacity((id) => research.has(id));
    const under = !inShip && headUnder(walker.pos);
    // the sea sings from a depth of 8 m (Plan 5.10): a chord now and then, from the walker's own depth
    const depthHere = under && body.walk.seaLevel !== null ? body.walk.radius + body.walk.seaLevel - walker.pos.length() : 0;
    const chord = singing.due(now / 1000, depthHere);
    if (chord) sound.chime(chord, 0.5, 3.5);
    breath.update(dt, under);
    // the air is gone: the swimmer comes up at the nearest shore (no damage, nothing is lost)
    const tick = airGauge.update(under && !rescuing, breath.air, breath.max);
    if (tick >= 0 && tick !== airTick) sound.tone('warn');
    airTick = tick;
    if (under && breath.air <= 0 && !rescuing) void drown();
    if (body.cave && body.cave.on !== research.has('maschine')) body.cave.setOn(research.has('maschine'));
  }
  // R: a photo of the known find in view; it is taken with the frame (below), where the view is final
  if (control && running && started && ready && !viewing && !menu.open && input.hit('foto')) snapRequest = true;
  // a shared place from the address: shown once the ground stands
  if (pendingView && running && started && ready && !rescuing) {
    const a = pendingView;
    pendingView = null;
    void enterViewer(a);
  }
  // aiming at a find on foot (with last frame's camera); one not yet in the codex can be analysed with E held
  aimed = control && !inShip ? scanner.aim(walker.pos, cam, fwdTmp.set(0, 0, -1).applyQuaternion(q)) : null;
  const analysable = aimed && !viewing && !codex.knows(aimed.entry) ? aimed : null;
  const progress = scanner.hold(analysable, input.held('analysieren'), running ? dt : 0);
  const step = Math.floor(progress * 8);
  if (step !== tickStep && progress > 0) sound.tick(progress);
  tickStep = step;
  // B held on a deposit the beam points at mines a unit (src/world/deposits.ts); mining needs the tool in hand,
  // the beam runs from the tool to the deposit while B is held.
  const fwdNow = fwdTmp.set(0, 0, -1).applyQuaternion(q);
  const aimedDeposit = control && !inShip && !viewing ? body.deposits.aim(cam, fwdNow) : null;
  const mining = aimedDeposit && inventory.hasTool() ? aimedDeposit : null;
  const holdingB = input.held('abbauen');
  const mined = body.deposits.work(mining, holdingB, running ? dt : 0);
  // on foot the tool is in hand; it is drawn once the camera and the figure stand for this frame (below)
  const onFoot = control && !inShip && !viewing;
  const hold = onFoot && inventory.hasTool();
  if (mined) {
    gain(mined);
    if (mining && !viewing) mapKnow.find(mining.data.id);
  }
  const near = !inShip && shipPoint(ship, 0, CENTRE_Y, 0, tmp).distanceTo(walker.pos) < BOARD_REACH;
  // the wheel is the camera's (the menu's pages take their own wheel); + and − zoom the planet map
  if (menu.open && menu.tab === 'planet') {
    if (['Equal', 'BracketRight', 'NumpadAdd'].some((k) => input.hitKey(k))) planetMap.zoomBy(1);
    if (['Minus', 'Slash', 'NumpadSubtract'].some((k) => input.hitKey(k))) planetMap.zoomBy(-1);
  } else if (inShip) shipCam.zoom(input.wheel());
  else views.zoom(input.wheel());
  // P: places the next built module on the flat ground ahead (on foot)
  if (control && input.hit('modul')) placeModule();
  if (control && input.hit('ansicht')) {
    if (inShip) shipCam.toggle();
    else views.next();
  }
  // E: get in when close, get out once landed (in flight E rolls); aimed at a find, E analyses instead
  if (control && !analysable && input.hit('einsteigen')) {
    const cave = body.cave;
    if (!inShip && !near && cave && cave.machine.distanceTo(walker.pos) < 3) {
      // the machine in the cave: an energy crystal switches it on, for good (the scanner's new function)
      if (research.has('maschine')) toast('Die Maschine läuft');
      else if (inventory.remove('kristall', 1)) {
        research.unlock('maschine');
        cave.setOn(true);
        toast('Die Maschine springt an: der Scan-Puls hört jetzt Vorkommen jenseits seiner Reichweite und sagt, wo sie summen', 'found', 4500);
        note(BRUMMEL.maschine, 'info', 4500);
      } else toast('Die Maschine braucht einen Energiekristall');
    } else if (!inShip && near) {
      startBoarding('in');
    } else if (inShip && ship.mode === 'landed') {
      startBoarding('out');
    } else if (inShip && ship.mode === 'hover') {
      toast('Erst landen (G)');
    }
  }
  if (!running || !ready || boarding) {
    // paused or waiting for the ground: nothing carries over
    pend.land = pend.autoLand = false;
    pend.yaw = pend.pitch = 0;
  }
  // getting in or out: no control until it is over (getting out, moving cuts the wave short)
  if (boarding && running && ready) {
    gameTime += dt;
    for (const cue of boarding.update(dt)) {
      if (cue === 'open' || cue === 'close') sound.hiss(cue === 'open');
      else if (cue === 'hop') {
        sound.hop();
        // the ship springs up a little when the pilot jumps off
        if (boarding.kind === 'out') shipModel.bump(-0.8);
      } else if (cue === 'seat') {
        sound.thump(0.3, 900);
        shipModel.bump(1.4);
      } else if (cue === 'touch') sound.thump(0.45);
    }
    if (boarding.canSkip && (input.axis('zurueck', 'vor') || input.axis('links', 'rechts') || input.held('hoch'))) boarding.finish();
    if (boarding.done) endBoarding(boarding);
  }
  if (running && ready && !boarding) {
    pend.yaw += m.dx * look.sensitivity;
    pend.pitch -= m.dy * look.sensitivity;
    if (inShip && control) {
      // a landed ship does not start before its engine is repaired (the station, I)
      const grounded = ship.mode === 'landed' && !research.has('triebwerk');
      // the note stays long enough to read, and points to the codex where the way is written down
      if (input.hit('landen')) grounded ? toast(BROKEN, 'info', 6000) : (pend.land = true);
      if (input.hit('automatik')) grounded ? toast(BROKEN, 'info', 6000) : (pend.autoLand = true);
    }
    const shipIn = noShipInput();
    const wi = noWalkInput();
    if (!control) {
      // the codex is open: no keys
    } else if (inShip) {
      // the arrow keys work like W A S D
      shipIn.throttle = input.axis('zurueck', 'vor');
      shipIn.strafe = input.axis('links', 'rechts');
      shipIn.lift = (input.held('hoch') ? 1 : 0) - (input.held('runter') ? 1 : 0);
      shipIn.roll = ship.mode === 'flight' || ship.mode === 'space' ? (input.held('rollen-rechts') ? 1 : 0) - (input.held('rollen-links') ? 1 : 0) : 0;
      shipIn.boost = input.held('boost');
      shipIn.brake = input.held('bremsen');
      shipIn.land = pend.land;
      shipIn.autoLand = pend.autoLand;
      shipIn.yaw = pend.yaw;
      shipIn.pitch = pend.pitch;
    } else {
      // on foot A and D (and the arrow keys) turn the figure; it walks forward and back only
      wi.z = input.axis('zurueck', 'vor') || (AUTOWALK ? 1 : 0);
      wi.x = 0;
      turnAxis = input.axis('links', 'rechts');
      wi.run = input.held('rennen');
      wi.jump = input.held('hoch');
      // C: sink in the water (Phase 5b)
      wi.dive = input.held('runter');
      wi.yaw = pend.yaw;
      wi.pitch = pend.pitch;
    }
    const targets = navTargets();
    const sw = shipWorld(), info = spaceInfo(targets);
    acc += dt;
    while (acc >= STEP) {
      gameTime += STEP;
      // the far planets move on during the frame (Mira and Pip only move in a way the frames take care of)
      for (const t of info.targets) if (t.vel) t.pos.addScaledVector(t.vel, STEP);
      if (inShip && drive) drive(ship, shipIn, STEP);
      // the ship steps also when empty (one can only leave it landed, where it stays put)
      for (const msg of stepShip(ship, shipIn, sw, EXPEDITION, STEP, info)) toast(msg);
      if (!inShip) {
        const wasOnGround = walker.onGround, wasWet = walker.wet, fall = -walker.vel.dot(tmp.copy(walker.pos).normalize());
        // the turn of this step, from the keys (the mouse's turn is in wi.yaw already)
        wi.yaw += turnAxis * WALK.turn * STEP;
        stepWalker(walker, wi, body.walk, STEP);
        if (!wasOnGround && walker.onGround && fall > 3) sound.thump(Math.min(1, fall / 12));
        // into the sea: a splash, the harder the fall
        if (!wasWet && walker.wet) sound.thump(Math.min(0.8, 0.3 + Math.max(0, fall) / 15), 700);
        if (walker.onGround) {
          // a step every 1.6 m walked (about two and a half a second), 2.2 m running
          stride += walker.vel.length() * STEP;
          if (stride > (wi.run ? 2.2 : 1.6)) {
            stride = 0;
            sound.step(body === mira ? surroundings().surface(tmp.copy(walker.pos).normalize()) : (body.planet.footstep ?? 'suit'), atm, wi.run);
          }
        }
      }
      shipIn.yaw = shipIn.pitch = 0;
      shipIn.land = shipIn.autoLand = false;
      wi.yaw = wi.pitch = 0;
      pend.land = pend.autoLand = false;
      pend.yaw = pend.pitch = 0;
      acc -= STEP;
    }
    keepOffFar(targets);
  }
  input.endFrame();

  // a crash: the explosion plays, then a new ship waits at the crash site
  if (explosion && running) {
    explosion.update(dt);
    if (!explosion.alive) {
      explosion.dispose();
      explosion = null;
    }
  }
  if (wreckTimer > 0 && running) {
    wreckTimer -= dt;
    if (wreckTimer <= 0) {
      const home = homeSpot();
      placeShip(home);
      shipCam.reset();
      toast(home.body === 'mira' ? 'Neues Schiff an der Absturzstelle' : `Neues Schiff bei ${home.name}`);
      void body.prebuild(shipPoint(ship, 0, CENTRE_Y, 0, new Vector3()));
    }
  }

  // near Pip the ship flies in Pip's frame, away from it in Mira's again (universe/frames.ts)
  if (inShip && ready && !boarding && !explosion && ship.mode !== 'wrecked') {
    const at = stateOf(body, fsA).pos.add(ship.pos);
    // on a pulse only the target's frame counts: one towards Mira (or away from where one is) leaves the frame at
    // once, where it arrives belongs to the target
    const pt = ship.pulse?.target;
    const moons = allBodies().filter((b) => b !== mira && b.built && (!pt || b.planet.id === pt))
      .map((b) => ({ id: b.planet.id, pos: stateOf(b, { pos: new Vector3(), vel: new Vector3() }).pos, radius: b.planet.radius }));
    const id = pickFrame(body === mira ? 'home' : body.planet.id, at, moons);
    setFrame(allBodies().find((b) => b.planet.id === id) ?? mira);
  }

  body.setMoving(inShip ? [] : shipColliders(ship));
  shipModel.update(ship, running ? dt : 0, { canopy: boarding?.canopy ?? 0, pilot: inShip || !!boarding?.seated, broken: !research.has('triebwerk') });
  // hovering low: a ring on the ground says whether the ship can land here
  const ground: GroundCheck | null = inShip && !boarding && ship.mode === 'hover' && gearClearance(ship, body.walk) < EXPEDITION.landMaxHeight
    ? landingCheck(ship, shipWorld(), EXPEDITION) : null;
  marker.show(ground, now / 1000);
  const up = (inShip ? ship.pos : walker.pos).clone().normalize();
  const speed = inShip ? ship.vel.length() : walker.vel.clone().addScaledVector(up, -walker.vel.dot(up)).length();
  // on foot only: in the ship the artificial horizon carries the compass
  updateCompass(inShip ? ship.pos : walker.pos, inShip ? new Vector3(0, 0, 1).applyQuaternion(ship.q) : walker.fwd, body === mira && !boarding && !inShip);
  const adt = running ? dt : 0;
  if (boarding) avatar.pose(boarding.pose(), adt);
  else if (inShip) {
    // the pilot in the seat, bouncing and wobbling with the ship's body
    avatar.pose({ pos: shipModel.seat(tmp), q: seatQuat(ship, seatQ), vel: ship.vel, pitch: 0, speed: 0, airborne: false, sitting: true }, adt);
  } else avatar.update(walker, speed, adt, hold && views.view !== 'first' ? (mining && holdingB ? mining.pos : aimPoint) : null);
  crosshair.classList.toggle('hidden', inShip || views.view !== 'first');
  if (boarding) {
    // glide from the old view to the new one, through a gentle rise so as not to cut through the ship
    if (boarding.kind === 'in') shipCam.place(ship, body.walk, dt, camTo, qTo);
    else views.place(walker, body.walk, camTo, qTo);
    const e = boarding.camBlend;
    cam.copy(camFrom).lerp(camTo, e).addScaledVector(up, Math.sin(Math.PI * e) * 3);
    q.copy(qFrom).slerp(qTo, e);
    eye.copy(cam);
  } else if (inShip) {
    shipCam.place(ship, body.walk, dt, cam, q);
    // after a crash: look at the place from the side and a little above
    if (ship.mode === 'wrecked') wreckView(cam, q);
    // the blast shakes the camera for a moment
    if (shake > 0) {
      const a = shake * shake * 1.2;
      cam.add(tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(a));
      shake = Math.max(0, shake - dt * 1.2);
    }
    eye.copy(cam);
  } else {
    eyePos(walker, eye);
    views.place(walker, body.walk, cam, q);
  }
  // the figure is hidden when the camera is in its head (first person, cockpit) and while the ship is wrecked
  avatar.root.visible = !(inShip && ship.mode === 'wrecked') && cam.distanceTo(tmp.copy(avatar.root.position).addScaledVector(up, 1.2)) > 1.1;
  // the tool and its beam, with this frame's camera and figure: in the first person the tool is held before the eye, in the
  // third and second the right hand holds it, the mouth a little ahead of the mitten towards the aim; idle, it points along the view
  const viewFwd = fwdTmp.set(0, 0, -1).applyQuaternion(q);
  const beamTo = mining && holdingB ? mining : null;
  aimPoint.copy(cam).addScaledVector(viewFwd, DEPOSIT.reach);
  const first = views.view === 'first';
  const shown = hold && (first || avatar.root.visible);
  const mouth = first ? toolPoint(cam, viewFwd) : avatar.mouth(beamTo ? beamTo.pos : aimPoint, mouthTmp);
  body.deposits.drawLaser(running ? dt : 0, shown, mouth, aimPoint, beamTo, !first);
  root.position.copy(cam).negate();
  camera.quaternion.copy(q);
  // the telescope (Plan 5.10): held in the ship, the view narrows and eases in; let go, it eases back to 70 degrees
  const fernTarget = inShip && !viewing && input.held('fernrohr') ? FERNROHR.fov : 70;
  const fernNext = camera.fov + (fernTarget - camera.fov) * Math.min(1, dt * 8);
  if (Math.abs(fernNext - camera.fov) > 1e-3) {
    camera.fov = fernNext;
    camera.updateProjectionMatrix();
  }
  manageFar();
  placeBodies();
  for (const b of allBodies()) b.placeWater();
  waterTime.value = now / 1000;
  // the painted detail near the camera needs the eye in the frame of the body underfoot (bodies do not turn)
  setDetailOrigin(tmp.copy(cam).sub(body.group.position));
  // the scan ring on the ground: its centre in view space
  const pl = scanner.pulse, ring = body.terrain.scan;
  if (pl) {
    ring.center.value.copy(pl.origin).sub(cam).applyQuaternion(qInv.copy(q).invert());
    ring.radius.value = pl.r;
    ring.on.value = 1 - (pl.r / scanner.range) ** 2;
  } else ring.on.value = 0;
  mira.finds.update(adt);
  swayClock.value = now / 1000;
  if (fish && body === mira) fish.update(now / 1000, adt, inShip || boarding ? null : eye);
  body.update(inShip ? cam : eye);
  // the others: as bodies only within DISC_FROM of them, farther off the sky draws them as discs
  body.group.visible = true;
  const viewer = inShip ? cam : eye;
  for (const b of allBodies()) {
    if (b === body) continue;
    b.terrain.scan.on.value = 0;
    const rel = tmp.copy(viewer).sub(b.group.position);
    const near = b.built && rel.length() < DISC_FROM + b.planet.radius;
    b.group.visible = near;
    if (near) b.update(rel, 0.5);
  }

  // the air thins with height over Mira: less haze, a darker sky, stars and planets come out
  const camHome = stateOf(body, fsA).pos.add(cam);
  // the air one is in: Mira's, or that of a planet with plain air (Dorn, Esse, Glas) when one is in its frame
  const lp = body !== mira && !body.planet.airless && !body.planet.sky.air ? body : null;
  const air = lp ?? mira, camAir = lp ? cam : camHome;
  const p = air.planet, k = p.radius / p.refRadius;
  const camAlt = camAir.length() - p.radius - (p.seaLevel ?? 0);
  atm = 1 - smooth(p.sky.fadeStart * k, p.sky.top * k, camAlt);
  const thin = Math.max(atm, 0.001) ** 2;
  // near the ground the haze over the distance (sky.haze), opening to the fog above with height over the ground
  const hz = p.sky.haze;
  let hazed = 0;
  if (hz) {
    const dir = hazeDir.copy(camAir).normalize();
    const overGround = camAir.length() - p.radius - Math.max(air.ground.height(dir), p.seaLevel ?? -Infinity);
    hazed = 1 - smooth(hz.low, hz.high, overGround);
  }
  fog.near = (hz ? p.sky.fogNear + (hz.near - p.sky.fogNear) * hazed : p.sky.fogNear) / thin;
  fog.far = (hz ? p.sky.fogFar + (hz.far - p.sky.fogFar) * hazed : p.sky.fogFar) / thin;
  // the time of day: the sky turns, the sun with it
  // (Mira's day is Mira's: away from it, out past Pip, the sky stops turning, or the far planets would race
  // round with it. The sun is then seen from where one is, not from Mira)
  const away = smooth(pipSky.orbit * 1.5, pipSky.orbit * 4, camHome.length());
  if (away < 1) day.advance(adt, up);
  sunDir.copy(day.sunDir);
  skyView.setSpin(day.spin);
  // a day of its own on a planet with plain air: the sun from the planet turns round the axis of Mira's day
  // (the ground does not turn, the sky does; the stars stand still for now)
  let dayf = 1;
  if (lp) {
    sunDir.copy(orbits.sun).applyQuaternion(day.spin).sub(stateOf(body, fsB).pos).normalize()
      .applyQuaternion(localSpin.setFromAxisAngle(day.axis, ((gameTime + lp.planet.seed * 0.37) / LOCAL_DAY) * Math.PI * 2));
    skyView.setSun(sunDir);
    // the stars turn the same way: first the day's turn, then the planet's own (the same as the sun above)
    skyView.setStarSpin(starSpin.copy(localSpin).multiply(day.spin));
    const upL = hazeDir.copy(cam).normalize();
    dayf = smooth(-0.12, 0.12, upL.dot(sunDir));
    const ls = localSky, sk = lp.planet.sky, dark = 0.08 + 0.92 * dayf;
    ls.up.copy(upL);
    ls.horizon.set(sk.horizon).multiplyScalar(dark);
    ls.zenith.set(sk.zenith).multiplyScalar(dark * dark);
    ls.atm = atm;
    ls.stars = 1 - dayf * atm;
    skyView.setLocal(ls);
  } else {
    skyView.setLocal(null);
  }
  // the puzzles on foot (Phase 6, systems/puzzles.ts). The observatory on Pip: a sight at Dorn above the horizon names
  // its frequency. The shadow ruin on Dorn: the sign shows while the stone's shadow lies on it, and reading it there
  // solves the puzzle. Each leaves a milestone, a codex entry and its fragment.
  if (running && ready && !inShip && !viewing) {
    const r = body.planet.radius;
    const feet = new Vector3().copy(walker.pos);
    const up = feet.clone().normalize();
    if (body.planet.id === OBSERVATORY.body && !research.has(OBSERVATORY.milestone)) {
      const near = chord(up, OBSERVATORY.dir, r) <= OBSERVATORY.reach;
      if (near) {
        if (!obsHinted) { obsHinted = true; toast(BRUMMEL.observatorium, 'info', 6000); }
        const dorn = navTargets().find((t) => t.id === OBSERVATORY.target);
        if (dorn && aimedAt(feet, fwdNow, up, dorn.pos, OBSERVATORY.cone)) {
          research.unlock(OBSERVATORY.milestone);
          codex.learn('observatorium', { place: addressOf(body.planet.id, up), date: new Date().toISOString().slice(0, 10) });
          revealGated(OBSERVATORY.milestone);
          toast(`Die Anlage leuchtet: Dorns Signal liegt auf Frequenz ${OBSERVATORY.freq}`, 'found', 6000);
        }
      }
    }
    if (body.planet.id === RUIN.body) {
      const near = chord(up, RUIN.dir, r) < 60;
      let lit = false;
      if (near) {
        const ground = body.walk.height;
        const ruinUp = new Vector3(RUIN.dir.x, RUIN.dir.y, RUIN.dir.z).normalize();
        const base = ruinUp.clone().multiplyScalar(r + ground(ruinUp));
        const signUp = new Vector3(RUIN.sign.x, RUIN.sign.y, RUIN.sign.z).normalize();
        const sign = signUp.clone().multiplyScalar(r + ground(signUp));
        lit = shadowed(sign, sunDir, base, ruinUp, RUIN.height, RUIN.radius);
        if (!ruinHinted) { ruinHinted = true; toast(BRUMMEL.schatten, 'info', 6000); }
        if (lit && !research.has(RUIN.milestone) && chord(up, signUp, r) <= RUIN.reach) {
          research.unlock(RUIN.milestone);
          codex.learn('schattenzeichen', { place: addressOf(body.planet.id, signUp), date: new Date().toISOString().slice(0, 10) });
          revealGated(RUIN.milestone);
          toast('Das Zeichen im Schatten ist gelesen. Ein Fragment liegt im Sand', 'found', 6000);
        }
      }
      body.puzzles.setSignLit(lit);
    }
  }
  // the signal receiver in the ship (Phase 6): [ and ] tune the dial; a hidden source that holds its level locks:
  // it is found, and the codex learns it (GDD, section 7)
  const listening = running && ready && inShip && !boarding && !menu.open;
  const hidden = audible(body);
  if (listening && hidden.length) {
    receiver.tune(adt, (input.held('abstimmen-rauf') ? 1 : 0) - (input.held('abstimmen-runter') ? 1 : 0));
    const nose = tmp.set(0, 0, 1).applyQuaternion(ship.q);
    const sources: Source[] = hidden.map((sig) => {
      const d = new Vector3().copy(sig.pos).sub(ship.pos);
      const dist = d.length();
      return { id: sig.id, freq: sig.freq, dist, cosAim: dist > 0 ? nose.dot(d) / dist : 0 };
    });
    const r = receiver.update(adt, sources);
    rxBest = r.best;
    if (r.locked) {
      const sig = hidden.find((h) => h.id === r.locked)!;
      body.finds.reveal(sig.id);
      codex.learn(sig.entry, { place: addressOf(body.planet.id, unitDir(sig.pos)), date: new Date().toISOString().slice(0, 10) });
      toast('Ein Signal: das Fragment liegt im Sand. Es steht im Codex', 'found', 5000);
      note(BRUMMEL.signal, 'info', 5000);
    }
  } else {
    receiver.reset();
    rxBest = null;
  }
  // Dorn by day: the sun's heat runs the walker's shield down unless Hitzeschutz I is built; the shield refills
  // elsewhere and outside the sun. Empty, the walker is sent back to the ship (heatStroke)
  if (running && ready) {
    const sunH = up.dot(sunDir);
    // the shade is only looked for when the sun is up, and only on Dorn on foot (a ray over the ground, 24 steps)
    const exposed = !inShip && body.planet.id === HAZARDS.heat.planet
      && heatExposed(sunH, HAZARDS.heat.sunFrom, research.has(HAZARDS.heat.protection) || sheltered(modules.all, body.planet.id, unitDir(walker.pos), body.planet.radius) !== undefined,
        sunH > HAZARDS.heat.sunFrom && inShade(walker.pos, sunDir, body.planet.radius, body.walk.height));
    if (exposed && !heatWarned) toast('Die Sonne brennt. Im Schatten oder mit Hitzeschutz I hält man es aus', 'info', 4500);
    heatWarned = exposed;
    const { empty } = heat.update(adt, exposed);
    // the gauge belongs to the cold on Glas, where it is drawn below
    if (body.planet.id !== HAZARDS.cold.planet) {
      heatGauge.setLabel('Hitze');
      heatGauge.update(exposed || heat.left < heat.max, heat.left / heat.max, exposed);
    }
    if (empty && !rescuing) void heatStroke();
  }
  // Glas: the cold runs the walker's shield down outside a shelter, unless Heizsystem is built (data/hazards.ts).
  // Empty, the walker wakes at the ship, as on Dorn
  if (running && ready && body.planet.id === HAZARDS.cold.planet) {
    // the warm vents (Plan 4.4 and 4.6): seen and warm only once the codex has drawn the gate; a second way besides Heizsystem
    const vented = codex.insights.some((i) => i.id === GLAS_WAERME.gate);
    body.waerme?.setShown(vented);
    const warm = vented && !inShip && !!body.waerme?.near(walker.pos);
    if (warm && !warmHinted) {
      warmHinted = true;
      toast(BRUMMEL.waerme, 'info', 6000);
    }
    const exposed = !inShip && !warm && !research.has(HAZARDS.cold.protection)
      && sheltered(modules.all, body.planet.id, unitDir(walker.pos), body.planet.radius) === undefined;
    if (exposed && !coldWarned) toast('Es ist eisig kalt. Ein Unterschlupf oder das Heizsystem hält einen warm', 'info', 4500);
    coldWarned = exposed;
    const { empty } = cold.update(adt, exposed);
    heatGauge.setLabel('Kälte');
    heatGauge.update(exposed || cold.left < cold.max, cold.left / cold.max, exposed);
    if (empty && !rescuing) void heatStroke('cold');
  }
  // a powered lab: entering its reach shows the open question once (Phase 6)
  const lab = !inShip && labHere(modules.all, body.planet.id, unitDir(walker.pos), body.planet.radius);
  if (lab && !labHint) {
    const q = codex.openQuestions()[0];
    toast(q ? `Im Labor: ${q.text}` : 'Im Labor: noch keine offene Frage', 'info', 4500);
  }
  labHint = lab;
  // the sandstorm: the fog closes in to a few tens of metres and opens again when it is over
  const stormTarget = dustStorm() ? 1 : 0;
  if (stormTarget !== stormAmt || stormAmt > 0) {
    stormAmt += (stormTarget - stormAmt) * Math.min(1, adt * 1.5 + 0.02);
    if (stormAmt > 0.01) fog.far += (HAZARDS.storm.fogFar - fog.far) * stormAmt;
    if (stormTarget === 1 && stormAmt > 0.5 && !stormWarned) {
      stormWarned = true;
      sound.tone('warn');
      toast('Sandsturm auf Dorn: die Sicht ist schlecht, der Scanner gibt keine Antwort', 'info', 4500);
    }
    if (stormTarget === 0) stormWarned = false;
  }
  if (!lp && away > 0) {
    sunDir.copy(orbits.sun).applyQuaternion(day.spin).addScaledVector(camHome, -away).normalize();
    skyView.setSun(sunDir);
  }
  skyView.update(camHome, fwdTmp.set(0, 0, -1).applyQuaternion(q), gameTime, atm);
  // Mira's shell of air belongs to Mira seen from nearby; farther off the disc stands for it
  skyView.rim.visible = mira.group.visible;
  // the thin glow round a planet seen from space: of the one one is at
  for (const b of allBodies()) b.rim?.update(sunDir, b === lp ? Math.min(1, (1 - atm) * 1.5) * 0.9 : 0);
  if (lp) {
    // the plain air: fog in the colour of its horizon, sunlight fading with the sun, a sky light that turns dark at night
    const hzc = lp.planet.sky.haze;
    fog.color.copy(localSky.horizon);
    if (hzc) fog.color.lerp(hazeTint.set(hzc.tint).multiplyScalar(0.12 + 0.88 * dayf), hzc.amount * hazed);
    sun.color.copy(SUN_COLOR).multiplyScalar(dayf);
    hemi.color.copy(localSky.zenith).lerp(NIGHT_LIGHT, 1 - dayf);
    hemi.intensity = LOOK.ambient * (0.5 + 0.5 * atm * dayf);
    lookUniforms.uRim.value = LOOK.rim * (0.2 + 0.8 * dayf);
    glowNight.value = 1 - dayf;
  } else if (skyView.air) {
    // the air at the camera (render/scatter.ts): haze in the colour of the horizon where one looks, sunlight
    // reddened by the air and gone on the night side, a sky light that turns dark blue at night
    const L = skyView.light;
    fog.color.copy(L.fog);
    // the haze's blue is daylight: at night it goes dark with the sky, or far hills would glow
    if (hz) fog.color.lerp(hazeTint.set(hz.tint).multiplyScalar(0.12 + 0.88 * L.day), hz.amount * hazed);
    // at night far hills stand dark against the sky instead of taking on the glow over the horizon
    fog.color.multiplyScalar(0.4 + 0.6 * L.day);
    sun.color.copy(SUN_COLOR).multiply(L.sun);
    hemi.color.copy(SKY_LIGHT).lerp(NIGHT_LIGHT, 1 - L.day);
    // a blue night, dark but readable
    hemi.intensity = LOOK.ambient * (0.55 + 0.45 * atm * L.day);
    // the rim light is a bright sky behind things: faint at night
    lookUniforms.uRim.value = LOOK.rim * (0.2 + 0.8 * L.day);
    glowNight.value = 1 - L.day;
  } else {
    hemi.intensity = LOOK.ambient * (0.3 + 0.7 * atm);
    lookUniforms.uRim.value = LOOK.rim;
  }
  // the eclipse (Plan 4.1): the sun dims with the share Pip covers, and the glow plants wake as at night
  sun.color.multiplyScalar(1 - ECLIPSE_DIM * eclipseNow);
  glowNight.value = Math.max(glowNight.value, eclipseNow);
  // under the sea (Phase 5b): the surface is over the eye. Then the sky is gone, the light goes out with the depth
  // and the murk closes the view (the sound follows in sound.update)
  // the sea's level now (the tide on Mira, Plan 4.2)
  const seaLevel = body.walk.seaLevel;
  const under = !inShip && !boarding && seaLevel !== null ? body.walk.radius + seaLevel - eye.length() : 0;
  const uw = smooth(0, 0.6, under);
  const deep = Math.max(0, under);
  underWater.value = uw;
  if (caustics && body === mira) caustics.update(now / 1000, eye, uw);
  skyView.group.visible = uw < 0.5;
  underTint.copy(UNDER_NEAR).lerp(UNDER_DEEP, 1 - Math.exp(-deep / 25));
  (scene.background as Color).copy(underTint).multiplyScalar(uw);
  if (uw > 0) {
    fog.color.lerp(underTint, uw);
    fog.near -= fog.near * uw;
    fog.far += (6 + 34 * Math.exp(-deep / 30) - fog.far) * uw;
    sun.color.lerp(UNDER_LIGHT, 0.7 * uw);
    hemi.color.lerp(UNDER_LIGHT, 0.7 * uw);
  }
  // the light fades with the depth: a tenth left at 20 m or so
  const lightK = 1 + (0.1 + 0.9 * Math.exp(-deep / 9) - 1) * uw;
  sun.intensity = LOOK.sun * lightK;
  hemi.intensity *= lightK;
  const space = atm < 0.02;
  if (space !== wasSpace) {
    toast(space ? 'Weltraum' : 'Zurück in der Atmosphäre');
    wasSpace = space;
  }
  // the soundscape: life is heard near the ground, by day other voices than at night
  const mp = mira.planet;
  const hearDir = hazeDir.copy(camHome).normalize();
  const overGround = camHome.length() - mp.radius - Math.max(mira.ground.height(hearDir), mp.seaLevel ?? -Infinity);
  const sur = surroundings();
  sur.update(hearDir, now / 1000, dt);
  // on a planet of its own the life is heard from its own ground; Mira's coast, forest and savanna do not reach there
  const lpOver = lp ? cam.length() - lp.planet.radius - Math.max(lp.ground.height(earDir.copy(cam).normalize()), lp.planet.seaLevel ?? -Infinity) : 0;
  sound.update({
    day: lp ? dayf : skyView.air ? skyView.light.day : 1,
    near: 1 - smooth(30, 400, lp ? lpOver : overGround),
    coast: lp ? 0 : sur.coast,
    lush: lp ? 0 : sur.lush,
    dry: lp ? 0 : sur.dry,
    scenery: lp?.planet.scenery,
    engine: ship.mode === 'landed' || ship.mode === 'wrecked' ? 0 : ship.mode === 'hover' ? 0.35 + Math.min(0.3, ship.vel.length() / 40) : 0.35 + ship.throttle * 0.65,
    hover: ship.mode !== 'flight' && ship.mode !== 'space',
    airSpeed: inShip ? ship.vel.length() : walker.vel.length(),
    // under the water the air sounds are gone: wind and the open world are heard only faintly
    air: atm * (1 - 0.8 * uw),
    inShip,
    submerged: uw,
  });
  // the shadow box on the ground ahead of the view (render/shadow.ts)
  shadowGround.copy(cam).normalize();
  shadowGround.multiplyScalar(body.planet.radius + Math.max(body.ground.height(shadowGround), body.planet.seaLevel ?? -Infinity));
  placeShadow(sun, sunDir, cam, shadowGround, tmp.copy(cam).normalize(), viewDir.set(0, 0, -1).applyQuaternion(q));

  markers.update(camera, cam, q, now / 1000, markLabel);
  // the target on screen; in space the other bodies carry their names. The body one stands on or flies low
  // over has no mark: it would sit under one's feet
  const nav = navTargets();
  if (menu.open) navMarkers.clear();
  else navMarkers.update(camera, cam, q, nav, navTarget, atm < 0.3 && started, (t) => surfaceDistance(t, cam) < t.radius * 0.5);
  if (menu.open && menu.tab === 'system') sysMap.draw(mapState(nav));
  if (menu.open && menu.tab === 'planet') {
    const frame = planetFrame();
    if (frame) planetMap.draw(planetView(frame));
    else menu.close();
  }
  if (mining) {
    const left = mining.wait > 0 ? `leer, wächst in ${Math.ceil(mining.wait)} s nach` : `B halten: ${resource(mining.data.resource).name} abbauen`;
    prompt.innerHTML = `${left}<div class="bar"><i style="width:${(body.deposits.progress * 100).toFixed(0)}%"></i></div>`;
    prompt.classList.remove('hidden');
  } else if (aimed) {
    const e = codex.entry(aimed.entry)!;
    if (analysable) prompt.innerHTML = `E halten: ${CATEGORY_LABEL[e.category]} analysieren<div class="bar"><i style="width:${(progress * 100).toFixed(0)}%"></i></div>`;
    else prompt.textContent = `${codex.title(e.id)} · im Codex (TAB)`;
    prompt.classList.remove('hidden');
  } else {
    prompt.textContent = 'E einsteigen';
    prompt.classList.toggle('hidden', !(near && control));
  }
  if (toastUntil && now > toastUntil) {
    toastEl.classList.add('off');
    toastUntil = 0;
  }

  const showHorizon = inShip && settings.horizon && ship.mode !== 'wrecked' && started && !menu.open;
  horizon.visible = showHorizon;
  if (showHorizon) {
    // speed and climb against the body nearest to its surface (at Dorn, not against Mira)
    const nb = nav.reduce((x, y) => (surfaceDistance(y, ship.pos) < surfaceDistance(x, ship.pos) ? y : x));
    horizon.update(nb.vel.lengthSq() ? { ...ship, vel: ship.vel.clone().sub(nb.vel) } : ship, body.planet.radius, ship.auto?.spot ?? null);
  }

  renderer.render(scene, camera);
  if (snapRequest) {
    snapRequest = false;
    takePhoto(cam, fwdTmp.set(0, 0, -1).applyQuaternion(q));
  }
  noteNewPrograms(camAlt);
  const work = performance.now() - t0;
  debug.frame(ms);

  const who = inShip ? ship.pos : walker.pos;
  const overSea = who.length() - body.planet.radius - (body.planet.seaLevel ?? 0);
  const ll = latLon(who);
  const toStart = up.distanceTo(startUp) * body.planet.radius;
  // the body nearest to its surface: the heights in the HUD count from it
  const vel = inShip ? ship.vel : walker.vel;
  const nearest = nav.reduce((a, b) => (surfaceDistance(b, who) < surfaceDistance(a, who) ? b : a));
  const nearGround = nearest.id === body.planet.id && surfaceDistance(nearest, who) < 20000;
  const where = body === mira && nearGround && toStart < 30000
    ? (toStart < 60 ? 'an der Absturzstelle' : `${fmtDistance(toStart)} bis zur Absturzstelle`)
    : nearGround ? `auf ${body.planet.name}` : `${fmtDistance(surfaceDistance(nearest, who))} über ${nearest.name}`;
  const tgt = navTarget ? nav.find((t) => t.id === navTarget) : undefined;
  let tgtLine = '';
  if (tgt) {
    const c = closingSpeed(tgt, who, vel), e = eta(tgt, who, vel);
    const moving = c >= 1 ? `nähert sich mit ${fmtSpeed(c)}${e === null ? '' : ` · da in ${fmtDuration(e)}`}` : c <= -1 ? `entfernt sich mit ${fmtSpeed(-c)}` : 'Abstand gleich';
    tgtLine = `<div class="target">Ziel ${tgt.name} · ${fmtDistance(Math.max(0, surfaceDistance(tgt, who)))} · ${moving}${tgt.landable ? '' : ' · noch nicht landbar'}</div>`;
  }
  const news = codex.unread ? ' · <span style="color:var(--accent)">neu im Codex (TAB)</span>' : '';
  if (inShip) {
    const overGround = Math.max(0, gearClearance(ship, body.walk));
    const keys = ship.mode === 'wrecked' ? 'Ein neues Schiff steht gleich an der Absturzstelle bereit'
      : ship.mode === 'landed' ? (research.has('triebwerk') ? 'G starten · E aussteigen · I Forschungsstation · V Cockpit · F Scan-Puls' : 'Das Triebwerk ist defekt · I Forschungsstation: Reparatur bauen · E aussteigen')
      : ship.auto ? 'Die Landeautomatik fliegt · L, Schub oder Steigen übernimmt wieder'
      : ship.landing ? 'sinkt zur Landung · G abbrechen'
      : ship.pulse ? 'Pulsantrieb · Shift loslassen bricht ab'
      : ship.mode === 'space' ? `Raumflug: Maus lenken · W/S Schub · Q/E rollen · X Stillstand · T Ziel · M Karte · O Systemkarte · Shift halten: Pulsantrieb ${tgt ? `zu ${tgt.name}` : 'zum Ziel'}`
      : ship.mode === 'hover' ? 'W/S Schub · Leertaste/C steigen/sinken · G landen · L Landeautomatik · X bremsen'
      : 'Maus lenken · W/S Schub · Shift Boost · Q/E rollen · X bremsen · L Landeautomatik';
    const label = ship.auto ? 'Landeautomatik' : MODE_LABEL[ship.mode];
    const groundInfo = ground ? ` · <span style="color:${ground.ok ? '#7dff9a' : '#ff8f80'}">Landen: ${ground.why}</span>` : '';
    hud.innerHTML = `<div class="place">${nearGround ? body.planet.name : `Bei ${nearest.name}`} · ${label}${news}${ship.landing ? ' · Landeanflug' : ''}${atm < 0.02 ? ' · Weltraum' : ''}${groundInfo}</div>`
      + `<div class="dim">${nearGround ? `${fmtDistance(overGround)} über Grund · ` : ''}${fmtSpeed(tmp.copy(ship.vel).sub(nearest.vel).length())} · Schub ${(ship.throttle * 100).toFixed(0)} % · ${SHIP_VIEW_LABEL[shipCam.view]} · ${where}</div>`
      + tgtLine
      + receiverLine()
      + goalLine()
      + `<div class="keys-hint">${keys}</div>`;
  } else {
    const question = codex.openQuestions()[0];
    hud.innerHTML = `<div class="place">${viewing ? 'Betrachter · ' : ''}${body.planet.name}${news}</div><div class="dim">${VIEW_LABEL[views.view]} · ${body.planet.seaLevel === null ? '' : `${overSea.toFixed(0)} m über dem Meer · `}${where}</div>`
      + tgtLine
      + `<div class="dim">Inventar: ${inventoryLine()}</div>`
      + (!inShip ? `<div class="dim">Jetpack ${tankLine()}</div>` : '')
      + goalLine()
      + (question ?  `<div class="dim">Offene Frage: ${question.text}</div>` : '')
      + `<div class="keys-hint">F Scan-Puls · E halten: analysieren · B halten: abbauen · TAB Codex · T Ziel · M Karte · O Systemkarte · K Inventar</div>`;
  }

  const f = debug.frameStats(), st = body.terrain.stats(), info = renderer.info.render;
  // the frame rate in the corner, four times a second (rewriting it every frame would be work for nothing)
  if (settings.fps && now > fpsNext) {
    fpsEl.textContent = `${f.fps.toFixed(0)} fps · ${f.median.toFixed(1)} ms`;
    fpsNext = now + 250;
  }
  debug.show([
    `${f.fps.toFixed(0)} fps · Bild ${f.median.toFixed(1)} ms · 5 % ${f.p95.toFixed(1)} ms`,
    `Arbeit ${work.toFixed(1)} ms · Draw Calls ${info.calls} · Dreiecke ${(info.triangles / 1000).toFixed(0)} k`,
    `Chunks ${st.visible}/${st.meshes} · Stufe ${st.finest}/${body.terrain.maxLevel} · Warteschlange ${st.queued} · ${body.terrain.inWorkers ? 'Worker' : 'Hauptfaden'}`,
    `Breite ${ll.lat.toFixed(4)}° · Länge ${ll.lon.toFixed(4)}°`,
    inShip
      ? `Schiff ${MODE_LABEL[ship.mode]} · ${speed.toFixed(1)} m/s · Schub ${(ship.throttle * 100).toFixed(0)} % · Querneigung ${(ship.bank * 57.3).toFixed(0)}°`
      : `Höhe ${overSea.toFixed(1)} m · ${walker.onGround ? 'am Boden' : 'in der Luft'} · ${speed.toFixed(1)} m/s`,
  ]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
