// Animals (Phase 5, GDD 9; Dorn in Phase 6): each kind is a small state machine with the same shape: a state, a timer,
// and a place it walks to. The curious visitor (besucher) walks to a landed ship and stops near it for a while, then
// wanders off again. The crystal thief (dieb), the crab, the desert lizard (echse) wander and run away when the walker
// comes close. The snail and the sand beetle (skarabaeus) only wander, the snail slowly. The rules are pure (step),
// the walking is here. Positions are unit directions on the planet, walked over the
// ground with the planet's height (no Math.random: a seeded generator keeps every visit the same).
import { BoxGeometry, CapsuleGeometry, ConeGeometry, Group, Matrix4, Mesh, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import type { CreatureData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { toon } from '../render/toon';
import { frameOf, spotAt, type Spot } from './place';

export type CreatureState = 'ruht' | 'wandert' | 'besucht' | 'geht' | 'flieht' | 'folgt';

export const CREATURE = {
  /** the snail walks at this share of the walking speed (it wanders, it does not run) */
  snail: 0.3,
  /** the visitor comes to a landed ship within this distance (m), stops this close (m), stays this long (s) */
  visitReach: 40,
  visitStop: 5,
  visitTime: 15,
  /** the thief runs when the walker comes within this distance (m), for this long (s) */
  fleeReach: 8,
  fleeTime: 6,
  /** the companion on Pip (Plan 5.10) follows the walker when it is farther than followStop (m) but within followReach (m), and keeps followDist (m) away */
  followReach: 40,
  followStop: 8,
  followDist: 6,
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
  // the companion of Pip (Plan 5.10): it comes along when the walker goes off, and stays a few metres away
  if (kind === 'begleiter') {
    if (state === 'folgt') return c.walkerDist <= CREATURE.followStop ? { state: 'ruht', timer: CREATURE.restTime } : { state, timer: t };
    if (c.walkerDist <= CREATURE.followReach && c.walkerDist > CREATURE.followStop) return { state: 'folgt', timer: 0 };
    if (state === 'ruht' && t <= 0) return { state: 'wandert', timer: CREATURE.restTime * 2 };
    if (state === 'wandert' && t <= 0) return { state: 'ruht', timer: CREATURE.restTime };
    return { state, timer: t };
  }
  // the snail, the sand beetle, the ice beetle, the seal and the ice raven only wander; they do not keep away
  if (kind === 'schnecke' || kind === 'skarabaeus' || kind === 'eiskaefer' || kind === 'robbe' || kind === 'eisrabe') {
    if (state === 'ruht' && t <= 0) return { state: 'wandert', timer: CREATURE.restTime * 2 };
    if (state === 'wandert' && t <= 0) return { state: 'ruht', timer: CREATURE.restTime };
    return { state, timer: t };
  }
  // dieb, krebs and echse: they keep away from the walker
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
  /** the walking cycle (rad) and the legs' pivots: they swing while the creature walks */
  phase: number;
  legs: Group[];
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
      const legs = build(group, d.kind, d.variant);
      this.group.add(group);
      const pos = home.pos.clone();
      this.list.push({ data: d, state: 'ruht', timer: CREATURE.restTime, pos, goal: pos.clone(), home, group, rnd: seeded(1000 + i * 77), phase: 0, legs });
      this.place(this.list[this.list.length - 1]);
    }
  }

  /** every frame: the state machines run on and the creatures walk and look where they go */
  update(dt: number, walker: Vector3, ship: Vector3, shipLanded: boolean, eclipse = 0) {
    for (const c of this.list) {
      // in a full eclipse the animals sleep where they stand (Plan 4.1)
      if (eclipse > 0.3) {
        c.state = 'ruht';
        c.timer = CREATURE.restTime;
        this.place(c);
        continue;
      }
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
      if (c.state === 'folgt') this.follow(c, walker);
      this.walk(c, dt);
      this.place(c);
      this.animate(c, dt);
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

  /** the companion keeps followDist metres from the walker, on the walker's side it stands on */
  private follow(c: Creature, walker: Vector3) {
    const off = c.pos.clone().sub(walker);
    if (off.lengthSq() < 1e-4) return;
    c.goal = walker.clone().add(off.normalize().multiplyScalar(CREATURE.followDist));
  }

  /** towards the goal over the ground, at walking or running speed */
  private walk(c: Creature, dt: number) {
    if (c.state === 'ruht' || c.state === 'besucht') return;
    const speed = c.state === 'flieht' ? CREATURE.run : c.state === 'folgt' ? CREATURE.run * 0.8 : c.data.kind === 'schnecke' ? CREATURE.walk * CREATURE.snail : CREATURE.walk;
    const to = c.goal.clone().sub(c.pos);
    const d = to.length();
    if (d < 1e-3) return;
    c.pos.addScaledVector(to, Math.min(1, (speed * dt) / d));
    // back onto the sphere at the ground's height
    const dir = c.pos.clone().normalize();
    c.pos.copy(dir.multiplyScalar(this.p.radius + this.ground.height({ x: dir.x, y: dir.y, z: dir.z })));
  }

  /**
   * the legs swing in a walking cycle while it walks (a trot when it runs), diagonal pairs together; at rest they
   * hang still. Each pivot's phase is in Creature.legs order: front left, front right, back left, back right.
   */
  private animate(c: Creature, dt: number) {
    const moving = c.state === 'wandert' || c.state === 'geht' || c.state === 'flieht' || c.state === 'folgt';
    if (moving) c.phase += dt * (c.state === 'flieht' ? 16 : 9);
    const amp = moving ? (c.state === 'flieht' ? 0.6 : 0.4) : 0;
    const offset = [0, Math.PI, Math.PI, 0];
    c.legs.forEach((leg, i) => {
      leg.rotation.x = Math.sin(c.phase + offset[i % 4]) * amp;
    });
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

/**
 * a small body on four legs, a head with two eyes: the visitor is pale, the thief dark with a crystal on its back.
 * Returns the leg pivots, hung at the hips, for the walking cycle (animate).
 */
function build(g: Group, kind: CreatureData['kind'], variant?: CreatureData['variant']): Group[] {
  if (kind === 'krebs') return buildKrebs(g, variant === 'glas');
  if (kind === 'begleiter') return buildBegleiter(g);
  if (kind === 'schnecke') return buildSchnecke(g);
  if (kind === 'echse') return buildEchse(g);
  if (kind === 'skarabaeus') return buildSkarabaeus(g);
  if (kind === 'eiskaefer') return buildSkarabaeus(g, 0xa9d8ea, 0xffffff);
  if (kind === 'pinguin') return buildPinguin(g);
  if (kind === 'robbe') return buildRobbe(g);
  if (kind === 'eisrabe') return buildEisrabe(g);
  const body = toon({ color: kind === 'besucher' ? 0xe8d9b8 : 0x3d3f57 });
  const accent = toon({ color: kind === 'besucher' ? 0x7fcf53 : 0x8ff0ff });
  const b = new Mesh(new CapsuleGeometry(0.28, 0.5, 4, 8), body);
  b.rotation.x = Math.PI / 2;
  b.position.y = 0.7;
  g.add(b);
  const head = new Mesh(new SphereGeometry(0.3, 12, 8), body);
  head.position.set(0, 0.9, 0.55);
  g.add(head);
  // legs in the order front left, front right, back left, back right (see Creatures.animate)
  const legs = [
    legPivot(g, -0.22, 0.2, 0.5, body),
    legPivot(g, 0.22, 0.2, 0.5, body),
    legPivot(g, -0.22, -0.2, 0.5, body),
    legPivot(g, 0.22, -0.2, 0.5, body),
  ];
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
  return legs;
}

/** a leg hung at its hip: a pivot at (x, h, z) with the leg hanging down from it */
function legPivot(g: Group, x: number, z: number, h: number, mat: ReturnType<typeof toon>): Group {
  const pivot = new Group();
  pivot.position.set(x, h, z);
  const leg = new Mesh(new BoxGeometry(0.1, 0.5, 0.1), mat);
  leg.position.y = -0.25;
  pivot.add(leg);
  g.add(pivot);
  return pivot;
}

/** the companion of Pip (Plan 5.10): a small pale orb with a glowing ring, hovering just over the ground, no legs */
function buildBegleiter(g: Group): Group[] {
  const shell = toon({ color: 0xdfe6f0 });
  const ring = toon({ color: 0x8ff0ff });
  const orb = new Mesh(new SphereGeometry(0.3, 12, 8), shell);
  orb.position.y = 0.6;
  g.add(orb);
  const halo = new Mesh(new TorusGeometry(0.42, 0.04, 6, 16), ring);
  halo.position.y = 0.6;
  g.add(halo);
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return [];
}

/** a seal on the ice: a grey-white body lying low, a dark head and two flippers that swing as it moves */
function buildRobbe(g: Group): Group[] {
  const fur = toon({ color: 0xa7b7c6 });
  const dark = toon({ color: 0x3b4a58 });
  const body = new Mesh(new CapsuleGeometry(0.26, 0.9, 4, 8), fur);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.3;
  g.add(body);
  const head = new Mesh(new SphereGeometry(0.2, 10, 8), dark);
  head.position.set(0, 0.36, 0.7);
  g.add(head);
  const legs = [legPivot(g, -0.22, 0.25, 0.3, fur), legPivot(g, 0.22, 0.25, 0.3, fur)];
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return legs;
}

/** an ice raven: a dark, hunched body on two thin legs, a pale beak and a crest of ice-blue feathers */
function buildEisrabe(g: Group): Group[] {
  const dark = toon({ color: 0x2e3442 });
  const ice = toon({ color: 0x9fe3f2 });
  const beak = toon({ color: 0xd8e4ea });
  const body = new Mesh(new SphereGeometry(0.2, 10, 8), dark);
  body.scale.set(0.9, 1, 1.3);
  body.position.y = 0.42;
  g.add(body);
  const head = new Mesh(new SphereGeometry(0.13, 8, 6), dark);
  head.position.set(0, 0.62, 0.2);
  g.add(head);
  const bill = new Mesh(new ConeGeometry(0.04, 0.16, 6), beak);
  bill.rotation.x = Math.PI / 2;
  bill.position.set(0, 0.6, 0.36);
  g.add(bill);
  const crest = new Mesh(new ConeGeometry(0.06, 0.18, 6), ice);
  crest.position.set(0, 0.78, 0.12);
  g.add(crest);
  const legs = [legPivot(g, -0.08, 0, 0.3, beak), legPivot(g, 0.08, 0, 0.3, beak)];
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return legs;
}

/** a penguin on the ice: a dark upright body, a white front, an orange beak and short orange feet that waddle */
function buildPinguin(g: Group): Group[] {
  const back = toon({ color: 0x2b3038 });
  const belly = toon({ color: 0xf4f7fa });
  const orange = toon({ color: 0xf0a040 });
  const body = new Mesh(new CapsuleGeometry(0.22, 0.5, 4, 8), back);
  body.position.y = 0.55;
  g.add(body);
  const front = new Mesh(new SphereGeometry(0.2, 10, 8), belly);
  front.scale.set(0.8, 1.3, 0.45);
  front.position.set(0, 0.55, 0.14);
  g.add(front);
  const beak = new Mesh(new ConeGeometry(0.06, 0.16, 6), orange);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.92, 0.24);
  g.add(beak);
  const legs = [legPivot(g, -0.1, 0, 0.45, orange), legPivot(g, 0.1, 0, 0.45, orange)];
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return legs;
}

/**
 * a crab on the sea floor: a flat brown shell and two claws that lift and lower as it walks. The glass crab on Glas
 * (Plan 5.2) is the same body in pale blue glass.
 */
function buildKrebs(g: Group, glass = false): Group[] {
  const shell = toon({ color: glass ? 0x9fdcf0 : 0xc0573d });
  const claw = toon({ color: glass ? 0xd6f4ff : 0xd9825f });
  const top = new Mesh(new SphereGeometry(0.4, 12, 8), shell);
  top.scale.set(1.3, 0.45, 1);
  top.position.y = 0.2;
  g.add(top);
  // the claws hang from their hinges and move as the crab walks; the two that walk pair up like legs
  const claws: Group[] = [];
  for (const x of [-0.5, 0.5]) {
    const pivot = new Group();
    pivot.position.set(x, 0.18, 0.3);
    const c = new Mesh(new BoxGeometry(0.22, 0.18, 0.45), claw);
    c.position.z = 0.2;
    pivot.add(c);
    g.add(pivot);
    claws.push(pivot);
  }
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  // the crab has no legs of its own to swing: the claws take the four places of the walking cycle
  return [claws[0], claws[1], claws[1], claws[0]];
}

/** a snail on the sea floor (Phase 5b): a soft brown body with a spiral shell on its back and two eye stalks */
function buildSchnecke(g: Group): Group[] {
  const body = toon({ color: 0xc9b48a });
  const shell = toon({ color: 0x9c6b3e });
  const foot = new Mesh(new CapsuleGeometry(0.22, 0.9, 4, 8), body);
  foot.rotation.x = Math.PI / 2;
  foot.scale.set(1, 1, 0.8);
  foot.position.y = 0.2;
  g.add(foot);
  const whorl = new Mesh(new SphereGeometry(0.32, 12, 8), shell);
  whorl.scale.set(1, 0.9, 1.1);
  whorl.position.set(0, 0.62, -0.1);
  g.add(whorl);
  for (const x of [-0.12, 0.12]) {
    const stalk = new Mesh(new BoxGeometry(0.05, 0.3, 0.05), body);
    stalk.position.set(x, 0.42, 0.5);
    g.add(stalk);
  }
  // the snail glides: its foot does not swing, so it has no legs to animate
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return [];
}

/** a desert lizard on four legs (Phase 6): a sand-coloured body with a dark back, a long tail and two eyes */
function buildEchse(g: Group): Group[] {
  const skin = toon({ color: 0xd49a55 });
  const back = toon({ color: 0x7a4a2c });
  const body = new Mesh(new CapsuleGeometry(0.2, 0.7, 4, 8), skin);
  body.rotation.x = Math.PI / 2;
  body.position.y = 0.45;
  g.add(body);
  const ridge = new Mesh(new BoxGeometry(0.1, 0.06, 0.9), back);
  ridge.position.set(0, 0.64, 0);
  g.add(ridge);
  // the tail points backwards: the cone's tip is turned to -Z
  const tail = new Mesh(new ConeGeometry(0.12, 0.8, 6), skin);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.42, -0.75);
  g.add(tail);
  const head = new Mesh(new SphereGeometry(0.2, 10, 8), skin);
  head.position.set(0, 0.5, 0.6);
  g.add(head);
  for (const x of [-0.12, 0.12]) {
    const eye = new Mesh(new SphereGeometry(0.05, 6, 4), back);
    eye.position.set(x, 0.6, 0.78);
    g.add(eye);
  }
  const legs = [
    legPivot(g, -0.24, 0.3, 0.38, skin),
    legPivot(g, 0.24, 0.3, 0.38, skin),
    legPivot(g, -0.24, -0.3, 0.38, skin),
    legPivot(g, 0.24, -0.3, 0.38, skin),
  ];
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return legs;
}

/** a sand beetle on four legs (Phase 6): a dark domed back with a pale stripe, a small head */
function buildSkarabaeus(g: Group, shellHex = 0x4a3626, stripeHex = 0xc9a06a): Group[] {
  const shell = toon({ color: shellHex });
  const stripe = toon({ color: stripeHex });
  const back = new Mesh(new SphereGeometry(0.38, 12, 8), shell);
  back.scale.set(1, 0.6, 1.2);
  back.position.y = 0.35;
  g.add(back);
  const line = new Mesh(new BoxGeometry(0.07, 0.03, 0.6), stripe);
  line.position.set(0, 0.6, 0);
  g.add(line);
  const head = new Mesh(new SphereGeometry(0.16, 8, 6), shell);
  head.position.set(0, 0.3, 0.5);
  g.add(head);
  const legs = [
    legPivot(g, -0.3, 0.2, 0.3, shell),
    legPivot(g, 0.3, 0.2, 0.3, shell),
    legPivot(g, -0.3, -0.2, 0.3, shell),
    legPivot(g, 0.3, -0.2, 0.3, shell),
  ];
  g.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  return legs;
}
