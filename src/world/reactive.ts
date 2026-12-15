// Reactive plants (Phase 5, GDD 9): plants that answer to the player and the ship. Three kinds, each a small
// state machine (the rules are pure and tested, step()):
// - Sporenpilz (Mira): closed; the scan pulse passing within reach opens it for a while: its cap lifts and it glows.
// - Wuestenblume (Dorn, Plan 5.4): open while the sun's heat is on it (warm), closed at night. The scan pulse does
//   not open it.
// - Frostblume (Glas, Plan 5.4): opens when the ship's landing or take-off shakes the ground near it (shake()), for
//   a while. The scan pulse does not open it.
// - Sprungpflanze: upright; the walker coming near bends it, and it springs up with a jump, then rests.
// - Signalpflanze: its leaves turn to the cave when the ship's pulse reaches it (the slice's puzzle), for a while.
// A plant that starts to turn sends a signal (onSignal). No DOM; the scan pulse arrives as ping() from main.ts.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import type { PlanetData, ReactivePlantData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { toon } from '../render/toon';
import { frameOf, spotAt, type Spot } from './place';

export type PlantState = 'zu' | 'offen' | 'geduckt' | 'gesprungen' | 'weist';

export const REACT = {
  /** the scan pulse opens a spore fungus when it starts within this distance (m), open for this long (s) */
  sporeReach: 15,
  sporeTime: 20,
  /** the walker bends a spring plant within this distance (m); bent for, then jumping for (s) */
  springReach: 2.5,
  springBend: 0.6,
  springJump: 1.2,
  /** the ship's pulse turns a signal plant when it starts within this distance (m); turned for this long (s) */
  signalReach: 60,
  signalTime: 40,
  /** a landing or take-off shakes a frost bloom within this distance (m) */
  shakeReach: 40,
};

/** what a plant is told this frame */
export interface Context {
  /** the walker is within springReach */
  walkerNear: boolean;
  /** a pulse started within the kind's reach since the last frame */
  pinged: boolean;
  /** the sun's heat is on the place (Dorn by day): a desert flower opens */
  warm?: boolean;
  /** the ground near it was shaken since the last frame: a frost bloom opens */
  shaken?: boolean;
}

/**
 * one frame of a plant's state machine. The timer counts down (s) while the plant stays in a state that has one.
 * Returns the new state and timer; a signal plant enters 'weist' when pinged (the caller emits the signal then).
 */
export function step(kind: ReactivePlantData['kind'], state: PlantState, timer: number, dt: number, c: Context): { state: PlantState; timer: number } {
  const t = timer - dt;
  if (kind === 'sporenpilz') {
    if (state === 'zu' && c.pinged) return { state: 'offen', timer: REACT.sporeTime };
    if (state === 'offen' && t <= 0) return { state: 'zu', timer: 0 };
  } else if (kind === 'wuestenblume') {
    // by the sun's heat: open for as long as it is warm, closed at once when it is not
    if (c.warm) return { state: 'offen', timer: REACT.sporeTime };
    if (state === 'offen') return { state: 'zu', timer: 0 };
  } else if (kind === 'frostblume') {
    if (state === 'zu' && c.shaken) return { state: 'offen', timer: REACT.sporeTime };
    if (state === 'offen' && t <= 0) return { state: 'zu', timer: 0 };
  } else if (kind === 'sprungpflanze') {
    if (state === 'zu' && c.walkerNear) return { state: 'geduckt', timer: REACT.springBend };
    if (state === 'geduckt' && t <= 0) return { state: 'gesprungen', timer: REACT.springJump };
    if (state === 'gesprungen' && t <= 0) return { state: 'zu', timer: 0 };
  } else {
    if (state === 'zu' && c.pinged) return { state: 'weist', timer: REACT.signalTime };
    if (state === 'weist' && t <= 0) return { state: 'zu', timer: 0 };
  }
  return { state, timer: Math.max(0, t) };
}

interface Plant {
  data: ReactivePlantData;
  spot: Spot;
  state: PlantState;
  timer: number;
  pinged: boolean;
  /** a landing or take-off shook the ground near it this frame (frost bloom) */
  shaken: boolean;
  group: Group;
  /** the parts that move: the whole plant for a spring plant (it bends at its foot), the cap, the leaves */
  moving: Group;
  cap?: Group;
  leaves?: Group;
  glow: MeshBasicMaterial;
}

export class ReactivePlants {
  readonly group = new Group();
  readonly list: Plant[] = [];
  /** a signal plant has started to turn towards the cave */
  onSignal: (id: string) => void = () => {};

  /**
   * the plants of this body, placed in metres from the start site. target: the spot the signal plants turn to
   * (the cave's entrance); null leaves their leaves as they are.
   */
  constructor(p: PlanetData, ground: Ground, data: ReactivePlantData[], sites: SiteData[], private target: Spot | null) {
    const frame = frameOf(p, sites);
    if (!frame) return;
    for (const d of data) {
      if (d.body !== p.id) continue;
      const spot = spotAt(p, ground, frame, d.east, d.north);
      const group = new Group();
      const glow = new MeshBasicMaterial({ color: 0x000000 });
      const pl: Plant = { data: d, spot, state: 'zu', timer: 0, pinged: false, shaken: false, group, moving: new Group(), glow };
      build(pl);
      group.position.copy(spot.pos).addScaledVector(spot.dir, -0.05);
      group.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), spot.dir);
      group.traverse((o) => {
        if (o instanceof Mesh) o.castShadow = true;
      });
      this.group.add(group);
      this.list.push(pl);
    }
  }

  /**
   * the scan pulse started at origin (planet frame): the plants within reach answer at the next frame. Only the
   * ship's pulse reaches a signal plant (fromShip); a spore fungus answers to any pulse.
   */
  ping(origin: Vector3, fromShip: boolean) {
    for (const pl of this.list) {
      const kind = pl.data.kind;
      if (kind === 'signalpflanze' && !fromShip) continue;
      const reach = kind === 'signalpflanze' ? REACT.signalReach : kind === 'sporenpilz' ? REACT.sporeReach : 0;
      if (reach && pl.spot.pos.distanceTo(origin) <= reach) pl.pinged = true;
    }
  }

  /** a landing or take-off at origin (planet frame) shakes the ground: frost blooms within reach open (Plan 5.4) */
  shake(origin: Vector3) {
    for (const pl of this.list) {
      if (pl.data.kind === 'frostblume' && pl.spot.pos.distanceTo(origin) <= REACT.shakeReach) pl.shaken = true;
    }
  }

  /**
   * every frame: the state machines run on and the parts follow; walker is the walker's position (planet frame).
   * warm: the sun's heat is on the body's ground where the walker is (Dorn by day, opens the desert flowers)
   */
  update(dt: number, walker: Vector3, warm = false) {
    for (const pl of this.list) {
      const near = pl.spot.pos.distanceTo(walker) <= REACT.springReach;
      const next = step(pl.data.kind, pl.state, pl.timer, dt, { walkerNear: near, pinged: pl.pinged, warm, shaken: pl.shaken });
      pl.pinged = false;
      pl.shaken = false;
      if (next.state === 'weist' && pl.state !== 'weist') this.onSignal(pl.data.id);
      pl.state = next.state;
      pl.timer = next.timer;
      this.pose(pl);
    }
  }

  /** the parts for the state: cap lifted, plant bent and jumping, leaves turned to the cave and glowing */
  private pose(pl: Plant) {
    const s = pl.state;
    if (pl.data.kind === 'sporenpilz' || pl.data.kind === 'wuestenblume' || pl.data.kind === 'frostblume') {
      const open = s === 'offen' ? 1 : 0;
      pl.cap!.rotation.x = -0.7 * open;
      pl.glow.color.setRGB(0.5 * open, 0.85 * open, 0.9 * open);
    } else if (pl.data.kind === 'sprungpflanze') {
      pl.moving.rotation.x = s === 'geduckt' ? 0.7 : s === 'gesprungen' ? 0.15 : 0;
      pl.moving.position.y = s === 'gesprungen' ? 0.5 * Math.sin((pl.timer / REACT.springJump) * Math.PI) : 0;
    } else {
      const on = s === 'weist' ? 1 : 0;
      pl.glow.color.setRGB(0.55 * on, 0.94 * on, on);
      if (this.target && pl.leaves) {
        // the bearing from the plant to the cave, in the plant's own frame (its up is +Y)
        const toCave = this.target.pos.clone().sub(pl.spot.pos).applyQuaternion(pl.group.quaternion.clone().invert());
        pl.leaves.rotation.y = on ? Math.atan2(toCave.x, toCave.z) : 0;
      }
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      }
    });
    this.group.removeFromParent();
  }
}

/** a part: its shape, its place, its colour ('glow': the plant's glow material) */
interface Part {
  geo: () => import('three').BufferGeometry;
  at: [number, number, number];
  color: number | 'glow';
  /** 'base' stays in the ground, 'moving' bends with the plant, 'cap' and 'leaves' are the moving groups */
  part: 'base' | 'moving' | 'cap' | 'leaves';
}

const SHAPES: Record<ReactivePlantData['kind'], Part[]> = {
  // a desert flower: a grey-green stalk, a cup of red-orange petals that opens, a yellow core that glows
  wuestenblume: [
    { geo: () => new CylinderGeometry(0.05, 0.07, 0.6, 6), at: [0, 0.3, 0], color: 0x8a9a5a, part: 'base' },
    { geo: () => new CylinderGeometry(0.36, 0.14, 0.2, 8), at: [0, 0, 0], color: 0xe0745a, part: 'cap' },
    { geo: () => new SphereGeometry(0.12, 8, 6), at: [0, 0.1, 0], color: 'glow', part: 'cap' },
  ],
  // an ice bloom: a pale blue stalk of frost, a cup of pale crystal that opens, a cold core that glows
  frostblume: [
    { geo: () => new CylinderGeometry(0.05, 0.08, 0.6, 6), at: [0, 0.3, 0], color: 0x8fb8c9, part: 'base' },
    { geo: () => new CylinderGeometry(0.34, 0.12, 0.2, 6), at: [0, 0, 0], color: 0xcdeff7, part: 'cap' },
    { geo: () => new SphereGeometry(0.12, 8, 6), at: [0, 0.1, 0], color: 'glow', part: 'cap' },
  ],
  sporenpilz: [
    { geo: () => new CylinderGeometry(0.07, 0.09, 0.6, 8), at: [0, 0.3, 0], color: 0xe8dcc0, part: 'base' },
    { geo: () => new CylinderGeometry(0.42, 0.22, 0.14, 12), at: [0, 0, 0], color: 0xb0688a, part: 'cap' },
    { geo: () => new SphereGeometry(0.1, 8, 6), at: [0.2, 0.06, 0.1], color: 'glow', part: 'cap' },
  ],
  sprungpflanze: [
    { geo: () => new CylinderGeometry(0.05, 0.06, 1.2, 6), at: [0, 0.6, 0], color: 0x5f9e4a, part: 'moving' },
    { geo: () => new SphereGeometry(0.26, 12, 8), at: [0, 1.25, 0], color: 0x7fcf53, part: 'moving' },
  ],
  signalpflanze: [
    { geo: () => new CylinderGeometry(0.06, 0.08, 1.8, 6), at: [0, 0.9, 0], color: 0x3b6e5a, part: 'base' },
    { geo: () => new BoxGeometry(0.12, 0.9, 0.02), at: [0, 1.9, 0.4], color: 'glow', part: 'leaves' },
    { geo: () => new BoxGeometry(0.12, 0.9, 0.02), at: [0, 1.9, -0.4], color: 'glow', part: 'leaves' },
  ],
};

/** builds a plant from its shape list: base parts into its group, moving parts into the moving group */
function build(pl: Plant) {
  pl.group.add(pl.moving);
  for (const p of SHAPES[pl.data.kind]) {
    const mat = p.color === 'glow' ? pl.glow : toon({ color: p.color });
    const m = new Mesh(p.geo(), mat);
    m.position.set(...p.at);
    if (p.part === 'base') pl.group.add(m);
    else if (p.part === 'moving') pl.moving.add(m);
    else if (p.part === 'cap') {
      // the cap is pivoted at the stalk's top: its own group, lifted as one
      if (!pl.cap) {
        pl.cap = new Group();
        pl.cap.position.set(0, 0.6, 0);
        pl.moving.add(pl.cap);
      }
      pl.cap.add(m);
    } else {
      if (!pl.leaves) {
        pl.leaves = new Group();
        pl.leaves.position.set(0, 0, 0);
        pl.moving.add(pl.leaves);
      }
      pl.leaves.add(m);
    }
  }
}
