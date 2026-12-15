// One body with everything on it: ground function, terrain mesh, sea, props, finds and the walking world.
// Rebuilt as a whole when the planet size changes in the debug panel.
import { Color, DoubleSide, Group, Mesh, SphereGeometry, type Vector3 } from 'three';
import type { FindData, PlanetData, SiteData } from '../data/types';
import { makeGround, type Ground } from '../gen/height';
import type { Dir } from '../gen/vec';
import type { Collider, WalkWorld } from '../player/walker';
import { withDetail } from '../render/detail';
import { groundColor } from '../render/palette';
import { PlainRim } from '../render/sky';
import { toon } from '../render/toon';
import { waterUniforms, withWaterGround, withWaterSurface, type WaterUniforms } from '../render/water';
import { workerSource } from '../terrain/pool';
import { Terrain } from '../terrain/terrain';
import { MIRA_DEPOSITS } from '../data/deposits/mira';
import { MIRA_CAVE } from '../data/cave/mira';
import { MIRA_FINDS } from '../data/finds/mira';
import { MIRA_WEG } from '../data/weg';
import { Weg, along } from './weg';
import { GLAS_WAERME } from '../data/waerme';
import { Waerme } from './waerme';
import { LuftBlasen } from './bubbles';
import { MIRA_BUBBLES } from '../data/bubbles';
import { MIRA_REACTIVE } from '../data/reactive/mira';
import { DORN_REACTIVE } from '../data/reactive/dorn';
import { GLAS_REACTIVE } from '../data/reactive/glas';
import { MIRA_CREATURES } from '../data/creatures/mira';
import { DORN_CREATURES } from '../data/creatures/dorn';
import { PIP_CREATURES } from '../data/creatures/pip';
import { GLAS_CREATURES } from '../data/creatures/glas';
import { GLAS_DEPOSITS } from '../data/deposits/glas';
import { Cave } from './cave';
import { Creatures } from './creatures';
import { Deposits } from './deposits';
import { Finds } from './finds';
import { ModuleView } from './modules';
import { PuzzleView } from './puzzles';
import type { PlacedModule } from '../systems/modules';
import { ReactivePlants } from './reactive';
import { buildProps, disposeProps, type Props } from './props';
import { Scatter } from './scatter';

export class Body {
  readonly group = new Group();
  readonly ground: Ground;
  readonly terrain: Terrain;
  readonly props: Props;
  readonly finds: Finds;
  /** the resources in the ground (Phase 5); none on bodies without them */
  readonly deposits: Deposits;
  /** the cave with its machine (Phase 5), none on other bodies */
  readonly cave: Cave | null;
  /** the two animals of the slice (Phase 5) */
  readonly creatures: Creatures;
  /** plants that react to the scan pulse, the walker and the ship (Phase 5) */
  readonly reactive: ReactivePlants;
  /** the puzzles' places on this body (Phase 6): the observatory on Pip, the shadow ruin on Dorn */
  readonly puzzles: PuzzleView;
  /** the functional modules placed on this body (Phase 6); none until one stands here */
  private modules: ModuleView | null = null;
  /** plants and rocks; none on an airless body */
  readonly scatter: Scatter | null;
  /** the path on Mira (Plan 3.5): from the cave to the survey point, shown in the low sun once the gate stands */
  readonly weg: Weg | null = null;
  /** the warm vents of Glas (Plan 4.4 and 4.6), shown once the codex has drawn the gate */
  readonly waerme: Waerme | null = null;
  /** the bubble plants on Mira's sea floor (Plan 4.8): the trail down to the deep */
  readonly bubbles: LuftBlasen | null = null;
  readonly walk: WalkWorld;
  /** the thin glowing edge seen from space, for a body with plain air (Dorn, Esse, Glas); none for Mira, which has
   * the scattering shell in the sky, and for airless Pip */
  readonly rim: PlainRim | null;
  /** the ground round the first eye is built: the body may be a frame to be in (main.ts) */
  built = false;
  private sea: Mesh | null = null;
  /** the tide (Plan 4.2): the sea stands `offset` metres above or below its base level. The surface, the water's shader
   * and the walker's sea follow; the ground does not change */
  setTide(offset: number) {
    if (this.seaBase === null) return;
    const R = this.walk.radius, level = this.seaBase + offset;
    if (this.sea) this.sea.scale.setScalar((R + level) / (R + this.seaBase));
    if (this.water) this.water.uWaterR.value = R + level;
    this.walk.seaLevel = level;
  }

  /** the water's uniforms (render/water.ts); null without sea */
  private water: WaterUniforms | null;
  /** the sea's base level over the radius (planet.seaLevel), null without sea (Plan 4.2) */
  private seaBase: number | null;
  /** obstacles that move, like the ship's hull; set every frame */
  private moving: Collider[] = [];

  /** workers: build the terrain chunks in web workers (false: on the main thread, for comparison) */
  constructor(readonly planet: PlanetData, sites: SiteData[], finds: FindData[], workers = true) {
    const p = planet;
    this.ground = makeGround(p, sites);
    // the ground: toon look without rim light, painted detail near the camera (render/detail.ts)
    const groundMat = toon({ vertexColors: true, fog: !p.airless }, { rim: false });
    withDetail(groundMat);
    this.water = waterUniforms(p);
    this.seaBase = p.seaLevel;
    if (this.water) withWaterGround(groundMat, this.water);
    this.terrain = new Terrain(
      { radius: p.radius, height: this.ground.height, color: groundColor(p) },
      groundMat,
      workers ? workerSource(p, sites) : null,
    );
    this.group.add(this.terrain.group);
    if (p.seaLevel !== null) {
      // a sphere shell, seen from above and, under the water, from below (Phase 5b; render/water.ts); the walker swims
      const seaMat = toon({ color: p.sky.sea, transparent: true, opacity: 0.88, side: DoubleSide });
      if (this.water) withWaterSurface(seaMat, this.water);
      this.sea = new Mesh(new SphereGeometry(p.radius + p.seaLevel, 384, 192), seaMat);
      this.sea.receiveShadow = true;
      this.group.add(this.sea);
    }
    this.finds = new Finds(p, this.ground, finds, sites);
    this.group.add(this.finds.group);
    this.puzzles = new PuzzleView(p, this.ground, sites);
    this.group.add(this.puzzles.group);
    this.deposits = new Deposits(p, this.ground, [...MIRA_DEPOSITS, ...GLAS_DEPOSITS], sites);
    this.group.add(this.deposits.group);
    const caveData = MIRA_CAVE.find((c) => c.body === p.id);
    this.cave = caveData ? new Cave(p, this.ground, caveData, sites) : null;
    if (this.cave) this.group.add(this.cave.group);
    const entrance = this.cave?.entrance;
    this.reactive = new ReactivePlants(p, this.ground, [...MIRA_REACTIVE, ...DORN_REACTIVE, ...GLAS_REACTIVE], sites, entrance ? { pos: entrance, dir: entrance.clone().normalize() } : null);
    this.group.add(this.reactive.group);
    this.creatures = new Creatures(p, this.ground, [...MIRA_CREATURES, ...DORN_CREATURES, ...GLAS_CREATURES, ...PIP_CREATURES], sites);
    this.group.add(this.creatures.group);
    const blocked = (d: Dir) => this.finds.blocks(d);
    this.props = buildProps(p, this.ground, sites, blocked);
    this.group.add(this.props.group);
    // the trail (Plan 3.6): the plants near the cave's entrance, where the Cartographers' machine stands
    this.scatter = p.airless ? null : new Scatter(p, this.ground, sites, blocked, this.terrain.scan, this.cave ? this.cave.entrance.clone().normalize() : null);
    if (this.scatter) this.group.add(this.scatter.group);
    if (p.id === MIRA_BUBBLES.body && p.seaLevel !== null) {
      this.bubbles = new LuftBlasen(p, this.ground, sites);
      this.group.add(this.bubbles.group);
    }
    if (p.id === GLAS_WAERME.body) {
      this.waerme = new Waerme(p, this.ground, sites, GLAS_WAERME.vents, GLAS_WAERME.reach);
      this.group.add(this.waerme.group);
    }
    const survey = MIRA_FINDS.find((f) => f.id === MIRA_WEG.to);
    if (this.cave && survey && p.id === MIRA_WEG.body) {
      const e = this.cave.entrance.clone().normalize();
      this.weg = new Weg(this.ground.height, p.radius, along({ x: e.x, y: e.y, z: e.z }, survey.dir, MIRA_WEG.stones));
      this.group.add(this.weg.group);
    }
    this.rim = !p.airless && !p.sky.air ? new PlainRim(p.radius, new Color(p.sky.zenith).lerp(new Color(p.sky.horizon), 0.4).getHex()) : null;
    if (this.rim) this.group.add(this.rim.mesh);
    this.walk = { radius: p.radius, g: p.g, seaLevel: p.seaLevel, height: this.ground.height, colliders: [...this.props.colliders, ...this.finds.colliders, ...(this.cave?.colliders ?? [])], shells: this.cave?.shells ?? [] };
  }

  /** builds everything around the eye, for the start: plants and rocks at once, the ground when the workers are done */
  async prebuild(eye: Vector3) {
    this.scatter?.prebuild(eye);
    this.refreshColliders();
    await this.terrain.prebuild(eye);
    this.walk.colliders = [...this.fixedColliders];
    this.built = true;
  }

  /** every frame, with the camera position in the planet frame */
  update(eye: Vector3, share = 1) {
    // with workers only turning finished arrays into meshes is left here: 2 ms (TECHNICAL_ARCHITECTURE, 2.3);
    // a body one is not on gets a smaller share
    this.terrain.update(eye, (this.terrain.inWorkers ? 2 : 4) * share);
    if (this.scatter?.update(eye, 3 * share)) this.refreshColliders();
    this.bubbles?.update();
  }

  /** after the scene has been moved for this frame: where the planet's centre is relative to the eye, for the water */
  placeWater() {
    if (this.water) this.group.getWorldPosition(this.water.uWaterCentre.value);
  }

  /** obstacles that move (the ship's hull): they join the fixed ones for walking */
  setMoving(c: Collider[]) {
    this.moving = c;
    this.refreshColliders();
  }

  /** the modules on this body are rebuilt from the placed list; their colliders are fixed obstacles (Phase 6) */
  setModules(list: PlacedModule[]) {
    this.modules?.dispose();
    this.modules = list.length ? new ModuleView(this.planet, this.ground, list) : null;
    if (this.modules) this.group.add(this.modules.group);
    this.refreshColliders();
  }

  /** only the fixed obstacles: trees and rocks, for the ship */
  get fixedColliders(): Collider[] {
    return [...this.props.colliders, ...this.finds.colliders, ...(this.scatter?.colliders ?? []), ...(this.cave?.colliders ?? []), ...(this.modules?.colliders ?? []), ...this.puzzles.colliders];
  }

  private refreshColliders() {
    this.walk.colliders = [...this.fixedColliders, ...this.moving];
  }

  dispose() {
    this.terrain.dispose();
    this.sea?.geometry.dispose();
    disposeProps(this.props);
    this.finds.dispose();
    this.deposits.dispose();
    this.cave?.dispose();
    this.reactive.dispose();
    this.creatures.dispose();
    this.scatter?.dispose();
    this.modules?.dispose();
    this.puzzles.dispose();
    this.rim?.dispose();
    this.group.removeFromParent();
  }
}
