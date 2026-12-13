// Animals of the slice (Phase 5, GDD 9): two kinds, each a small state machine with the same shape: a state, a
// timer, and a place it walks to. The curious visitor (besucher) walks to a landed ship and stops near it for a
// while, then wanders off again. The crystal thief (dieb) wanders, and runs away when the walker comes close.
// The rules are pure (step), the walking is here. Positions are unit directions on the planet, walked over the
// ground with the planet's height (no Math.random: a seeded generator keeps every visit the same).
import { BoxGeometry, CapsuleGeometry, Group, Matrix4, Mesh, SphereGeometry, Vector3 } from 'three';
import type { CreatureData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { toon } from '../render/toon';
import { frameOf, spotAt, type Spot } from './place';

export type CreatureState = 'ruht' | 'wandert' | 'besucht' | 'geht' | 'flieht';

export const CREATURE = {
  /** the visitor comes to a landed ship within this distance (m), stops this close (m), stays this long (s) */
  visitReach: 40,
  visitStop: 5,
  visitTime: 15,
  /** the thief runs when the walker comes within this distance (m), for this long (s) */
  fleeReach: 8,
  fleeTime: 6,
  /** walking speeds (m/s) */
  walk: 1.6,
  run: 4.5,
  /** how long a wander or a rest lasts (s) */
  restTime: 4,
};

export interface CreatureContext {
  /** the distance from the creature to the ship (m) and whether the ship is landed */
  shipDist: number;
  shipLanded: boolean;
  /** the distance from the creature to the walker (m) */
  walkerDist: number;
  /** the creature has reached the place it walks to */
  arrived: boolean;
}

/**
 * one frame of a creature's state machine. Returns the new state and timer (the time left in it, s).
 * 'arrived' is true when it stands at its place; a visitor that is there waits (visitTime), then goes away.
 */
export function step(kind: CreatureData['kind'], state: CreatureState, timer: number, dt: number, c: CreatureContext): { state: CreatureState; timer: number } {
  const t = Math.max(0, timer - dt);
  if (kind === 'besucher') {
    if ((state === 'ruht' || state === 'wandert' || state === 'geht') && c.shipLanded && c.shipDist < CREATURE.visitReach) {
      return { state: 'besucht', timer: CREATURE.visitTime };
    }
    if (state === 'besucht' && !c.shipLanded) return { state: 'geht', timer: CREATURE.restTime };
    if (state === 'besucht' && t <= 0) return { state: 'geht', timer: CREATURE.restTime };
    if (state === 'geht' && t <= 0) return { state: 'wandert', timer: CREATURE.restTime };
    if (state === 'ruht' && t <= 0) return { state: 'wandert', timer: CREATURE.restTime };
    if (state === 'wandert' && t <= 0) return { state: 'ruht', timer: CREATURE.restTime };
    return { state, timer: t };
  }
  // dieb and krebs: they keep away from the walker
  if (state !== 'flieht' && c.walkerDist < CREATURE.fleeReach) return { state: 'flieht', timer: CREATURE.fleeTime };
  if (state === 'flieht' && t <= 0) return { state: 'ruht', timer: CREATURE.restTime };
  if (state === 'ruht' && t <= 0) return { state: 'wandert', timer: CREATURE.restTime };
  if (state === 'wandert' && t <= 0) return { state: 'ruht', timer: CREATURE.restTime };
  return { state, timer: t };
}

/** a seeded generator: the same sequence every time for the same creature */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Creature {
  data: CreatureData;
  state: CreatureState;
  timer: number;
  /** where it stands and where it walks to (planet frame, on the ground) */
  pos: Vector3;
  goal: Vector3;
  /** how far from the start site it may wander (m) */
  home: Spot;
  group: Group;
  rnd: () => number;
}

export class Creatures {
  readonly group = new Group();
  readonly list: Creature[] = [];
  private p: PlanetData;
  private ground: Ground;

  constructor(p: PlanetData, ground: Ground, data: CreatureData[], sites: SiteData[]) {
    this.p = p;
    this.ground = ground;
    const frame = frameOf(p, sites);
    if (!frame) return;
    for (const [i, d] of data.filter((x) => x.body === p.id).entries()) {
      const home = spotAt(p, ground, frame, d.east, d.north);
      const group = new Group();
      build(group, d.kind);
      this.group.add(group);
      const pos = home.pos.clone();
      this.list.push({ data: d, state: 'ruht', timer: CREATURE.restTime, pos, goal: pos.clone(), home, group, rnd: seeded(1000 + i * 77) });
      this.place(this.list[this.list.length - 1]);
    }
  }

  /** every frame: the state machines run on and the creatures walk and look where they go */
  update(dt: number, walker: Vector3, ship: Vector3, shipLanded: boolean) {
    for (const c of this.list) {
      const arrived = c.pos.distanceTo(c.goal) < 0.5;
      const ctx: CreatureContext = {
        shipDist: c.pos.distanceTo(ship),
        shipLanded,
        walkerDist: c.pos.distanceTo(walker),
        arrived,
      };
      const next = step(c.data.kind, c.state, c.timer, dt, ctx);
      if (next.state !== c.state) this.choose(c, next.state, walker, ship);
      c.state = next.state;
      c.timer = next.timer;
      this.walk(c, dt);
      this.place(c);
    }
  }

  /** the place it walks to for a new state */
  private choose(c: Creature, s: CreatureState, walker: Vector3, ship: Vector3) {
    if (s === 'besucht') {
      // stop at the visit's distance from the ship, on the creature's side
      const away = c.pos.clone().sub(ship).normalize().multiplyScalar(CREATURE.visitStop * 0.8);
      c.goal = ship.clone().add(away);
    } else if (s === 'flieht') {
      const away = c.pos.clone().sub(walker).normalize().multiplyScalar(18);
      c.goal = c.pos.clone().add(away);
    } else {
      // a wander: a random place within 25 m of home
      const a = c.rnd() * Math.PI * 2, r = 4 + c.rnd() * 20;
      const off = new Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(r);
      c.goal = c.home.pos.clone().add(off);
    }
  }

  /** towards the goal over the ground, at walking or running speed */
  private walk(c: Creature, dt: number) {
    if (c.state === 'ruht' || c.state === 'besucht') return;
    const speed = c.state === 'flieht' ? CREATURE.run : CREATURE.walk;
    const to = c.goal.clone().sub(c.pos);
    const d = to.length();
    if (d < 1e-3) return;
    c.pos.addScaledVector(to, Math.min(1, (speed * dt) / d));
    // back onto the sphere at the ground's height
    const dir = c.pos.clone().normalize();
    c.pos.copy(dir.multiplyScalar(this.p.radius + this.ground.height({ x: dir.x, y: dir.y, z: dir.z })));
  }

  /** the group on the ground, its head (+Z) towards the way it walks */
  private place(c: Creature) {
    const up = c.pos.clone().normalize();
    c.group.position.copy(c.pos);
    const ahead = c.goal.clone().sub(c.pos);
    ahead.sub(up.clone().multiplyScalar(ahead.dot(up)));
    if (ahead.lengthSq() < 1e-6) {
      c.group.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up);
      return;
    }
    const fwd = ahead.normalize();
    const x = new Vector3().crossVectors(up, fwd).normalize();
    c.group.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, up, fwd));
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

/** a small body on four legs, a head with two eyes: the visitor is pale, the thief dark with a crystal on its back */
function build(g: Group, kind: CreatureData['kind']) {
  if (kind === 'krebs') return buildKrebs(g);
  const body = toon({ color: kind === 'besucher' ? 0xe8d9b8 : 0x3d3f57 });
  const accent = toon({ color: kind === 'besucher' ? 0x7fcf53 : 0x8ff0ff });
  const b = new Mesh(new CapsuleGeometry(0.28, 0.5, 4, 8), body);
  b.rotation.x = Math.PI / 2;
  b.position.y = 0.7;
  g.add(b);
  const head = new Mesh(new SphereGeometry(0.3, 12, 8), body);
  head.position.set(0, 0.9, 0.55);
  g.add(head);
  for (const x of [-0.22, 0.22]) {
    const leg = new Mesh(new BoxGeometry(0.1, 0.5, 0.1), body);
    leg.position.set(x, 0.25, 0.2);
    g.add(leg);
    const legB = leg.clone();
    legB.position.z = -0.2;
    g.add(legB);
  }
  if (kind === 'dieb') {
    const crystal = new Mesh(new SphereGeometry(0.16, 8, 6), accent);
    crystal.position.set(0, 1.05, -0.1);
    g.add(crystal);
  } else {
    const antenna = new Mesh(new BoxGeometry(0.05, 0.35, 0.05), accent);
    antenna.position.set(0, 1.25, 0.55);
    g.add(antenna);
  }
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
}

/** a crab on the sea floor: a flat brown shell, two claws and eyes on stalks */
function buildKrebs(g: Group) {
  const shell = toon({ color: 0xc0573d });
  const claw = toon({ color: 0xd9825f });
  const top = new Mesh(new SphereGeometry(0.4, 12, 8), shell);
  top.scale.set(1.3, 0.45, 1);
  top.position.y = 0.2;
  g.add(top);
  for (const x of [-0.5, 0.5]) {
    const c = new Mesh(new BoxGeometry(0.22, 0.18, 0.45), claw);
    c.position.set(x, 0.18, 0.5);
    g.add(c);
  }
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
}
