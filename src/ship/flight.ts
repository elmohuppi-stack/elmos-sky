// The ship's arcade flight model (GDD, section 7), in the planet frame like the walker. One model for both
// modes: the throttle (W, S) sets the wanted speed. Below hoverMax the ship hovers: it holds its height,
// stays level and drifts where the mouse looks. Above it flies: the nose follows the mouse with some
// inertia, the flight path follows the nose, it banks into turns and rolls back to the horizon by itself.
// No fuel, no orbital mechanics, gravity is carried by the engines (VISION: arcade flying).
// Landing with G checks the four gear feet for slope and water. The landing automatic (L) picks a flat,
// dry place near where the ship would stop, flies there and lands. Touching the ground or an obstacle
// gently bounces; faster than crashSpeed into the surface destroys the ship (mode 'wrecked').
// No DOM, no WebGL.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { ShipSpec } from '../data/types';
import type { Collider, WalkWorld } from '../player/walker';

export type ShipMode = 'landed' | 'hover' | 'flight' | 'wrecked';

export const MODE_LABEL: Record<ShipMode, string> = { landed: 'Gelandet', hover: 'Schweben', flight: 'Flug', wrecked: 'Zerstört' };

/** the landing automatic: where it lands (a unit direction), and whether the place was checked up close */
export interface AutoLand {
  spot: Vector3;
  checked: boolean;
}

export interface Ship {
  /** between the four gear feet (on the ground when landed), planet frame */
  pos: Vector3;
  vel: Vector3;
  /** attitude: +Z is the nose, +Y up, +X left */
  q: Quaternion;
  /** where the mouse points: a heading along the ground and a pitch over it, rad */
  aim: Vector3;
  aimPitch: number;
  /** 0..1 */
  throttle: number;
  mode: ShipMode;
  /** sinking for a landing (G) */
  landing: boolean;
  /** roll angle, rad, right wing down positive; the manual part from Q and E */
  bank: number;
  roll: number;
  /** the landing automatic, while it flies */
  auto: AutoLand | null;
}

export interface ShipInput {
  /** mouse this step, rad: turn right (+), look up (+) */
  yaw: number;
  pitch: number;
  /** -1, 0, 1: S, nothing, W */
  throttle: number;
  /** -1..1: A, D */
  strafe: number;
  /** -1..1: C, Space */
  lift: number;
  /** -1..1: Q, E */
  roll: number;
  boost: boolean;
  /** X: throttle to zero and brake to a stop */
  brake: boolean;
  /** G pressed this step: land or take off */
  land: boolean;
  /** L pressed this step: landing automatic on or off */
  autoLand: boolean;
}

export const noShipInput = (): ShipInput => ({ yaw: 0, pitch: 0, throttle: 0, strafe: 0, lift: 0, roll: 0, boost: false, brake: false, land: false, autoLand: false });

/** the four gear feet in the ship frame (x, z), at y = 0 */
export const GEAR: [number, number][] = [[2.2, 3.4], [-2.2, 3.4], [2.2, -3.0], [-2.2, -3.0]];
/** points of the hull kept above the ground: the feet, nose, tail and wing tips */
const HULL: [number, number, number][] = [
  ...GEAR.map(([x, z]): [number, number, number] => [x, 0, z]),
  [0, 1.6, 6.4], [0, 1.6, -5.4], [6.6, 1.5, -1.2], [-6.6, 1.5, -1.2],
];
/** the hull as spheres (x, y, z, r) for the walker: fuselage and wings */
export const HULL_SPHERES: [number, number, number, number][] = [
  [0, 1.9, 3.4, 1.7], [0, 1.9, 0, 1.7], [0, 1.9, -3.4, 1.7], [4.2, 1.5, -1.2, 1.1], [-4.2, 1.5, -1.2, 1.1],
];
/** the cockpit, ship frame, and the centre of the hull for camera and obstacles */
export const COCKPIT = new Vector3(0, 3.0, 2.6);
export const CENTRE_Y = 1.9;
/** radius of the hull against trees and rocks */
const BODY_R = 4;

const up = new Vector3(), right = new Vector3(), target = new Vector3(), diff = new Vector3(), d = new Vector3();
const nose = new Vector3(), want = new Vector3(), sUp = new Vector3(), tmp = new Vector3(), qd = new Quaternion();
const qt = new Quaternion(), qi = new Quaternion(), m = new Matrix4(), xAxis = new Vector3();

/** the surface under direction dir: the ground, or the sea where it is higher */
export function surfaceR(world: WalkWorld, dir: Vector3): number {
  return world.radius + Math.max(world.height(dir), world.seaLevel ?? -Infinity);
}

/** a point given in the ship frame, in the planet frame */
export function shipPoint(s: Ship, x: number, y: number, z: number, out: Vector3): Vector3 {
  return out.set(x, y, z).applyQuaternion(s.q).add(s.pos);
}

/** attitude from a nose direction and an up direction (made perpendicular to the nose) */
function attitude(fwd: Vector3, upDir: Vector3, out: Quaternion): Quaternion {
  const z = tmp.copy(fwd).normalize();
  const y = d.copy(upDir).addScaledVector(z, -upDir.dot(z)).normalize();
  xAxis.crossVectors(y, z);
  m.makeBasis(xAxis, y, z);
  return out.setFromRotationMatrix(m);
}

/** lowest clearance of the four feet over the surface, m */
export function gearClearance(s: Ship, world: WalkWorld): number {
  let min = Infinity;
  for (const [x, z] of GEAR) {
    shipPoint(s, x, 0, z, d);
    min = Math.min(min, d.length() - surfaceR(world, d.normalize()));
  }
  return min;
}

/** where the four feet would stand: ground points under them, and whether that is water */
export function footing(s: Ship, world: WalkWorld) {
  const pts: Vector3[] = [];
  let lo = Infinity, hi = -Infinity, wet = false;
  for (const [x, z] of GEAR) {
    const dir = shipPoint(s, x, 0, z, new Vector3()).normalize();
    const h = world.height(dir);
    if (world.seaLevel !== null && h < world.seaLevel) wet = true;
    const r = world.radius + h;
    lo = Math.min(lo, r);
    hi = Math.max(hi, r);
    pts.push(dir.multiplyScalar(r));
  }
  return { pts, spread: hi - lo, wet };
}

/** puts the ship on its feet: the plane through the four ground points, heading along the aim */
function settle(s: Ship, world: WalkWorld) {
  const { pts } = footing(s, world);
  const n = new Vector3().subVectors(pts[0], pts[3]).cross(new Vector3().subVectors(pts[1], pts[2])).normalize();
  const radial = s.pos.clone().normalize();
  if (n.dot(radial) < 0) n.negate();
  const centre = pts.reduce((a, p) => a.add(p), new Vector3()).multiplyScalar(0.25);
  const fwd = new Vector3(0, 0, 1).applyQuaternion(s.q);
  fwd.addScaledVector(n, -fwd.dot(n));
  attitude(fwd.lengthSq() > 1e-8 ? fwd : s.aim, n, s.q);
  s.pos.copy(centre);
  s.vel.set(0, 0, 0);
  s.bank = s.roll = 0;
  s.mode = 'landed';
  s.landing = false;
  s.auto = null;
  s.throttle = 0;
}

/** a ship standing on the ground in direction dir, nose along facing */
export function newShip(world: WalkWorld, dir: Vector3, facing: Vector3): Ship {
  const u = dir.clone().normalize();
  const aim = facing.clone().addScaledVector(u, -facing.dot(u)).normalize();
  const s: Ship = {
    pos: u.clone().multiplyScalar(surfaceR(world, u)), vel: new Vector3(), q: attitude(aim, u, new Quaternion()),
    aim, aimPitch: 0, throttle: 0, mode: 'landed', landing: false, bank: 0, roll: 0, auto: null,
  };
  settle(s, world);
  return s;
}

/** the surface's normal under direction dir (ground or sea), from its heights 2 m around */
function surfaceNormal(world: WalkWorld, dir: Vector3, out: Vector3): Vector3 {
  const u = sN.copy(dir).normalize();
  const t1 = sA.set(1, 0, 0).addScaledVector(u, -u.x);
  if (t1.lengthSq() < 0.1) t1.set(0, 1, 0).addScaledVector(u, -u.y);
  t1.normalize();
  const t2 = sB.crossVectors(u, t1);
  const e = 2, a = e / world.radius;
  const h0 = surfaceR(world, u);
  const h1 = surfaceR(world, sC.copy(u).addScaledVector(t1, a).normalize());
  const h2 = surfaceR(world, sC.copy(u).addScaledVector(t2, a).normalize());
  return out.copy(u).addScaledVector(t1, -(h1 - h0) / e).addScaledVector(t2, -(h2 - h0) / e).normalize();
}
const sN = new Vector3(), sA = new Vector3(), sB = new Vector3(), sC = new Vector3();

/** the ground around direction dir is fit to land on: dry, flat enough for the feet in any heading, no tree */
function goodSpot(world: WalkWorld, dir: Vector3, spec: ShipSpec): number {
  const u = dir;
  const h0 = world.height(u);
  if (world.seaLevel !== null && h0 < world.seaLevel + 0.3) return Infinity;
  const t1 = sA.set(1, 0, 0).addScaledVector(u, -u.x);
  if (t1.lengthSq() < 0.1) t1.set(0, 1, 0).addScaledVector(u, -u.y);
  t1.normalize();
  const t2 = sB.crossVectors(u, t1);
  // a ring through the feet (they stand 3.7 to 4.1 m from the middle), so the heading does not matter
  const most = spec.landMaxSpread * 0.85;
  let lo = h0, hi = h0;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = 4.1 / world.radius;
    const h = world.height(sC.copy(u).addScaledVector(t1, Math.cos(a) * r).addScaledVector(t2, Math.sin(a) * r).normalize());
    if (world.seaLevel !== null && h < world.seaLevel + 0.3) return Infinity;
    lo = Math.min(lo, h);
    hi = Math.max(hi, h);
    if (hi - lo > most) return Infinity;
  }
  const spread = hi - lo;
  const at = sC.copy(u).multiplyScalar(world.radius + h0);
  for (const c of world.colliders) {
    const away = sN.subVectors(c.center, at);
    away.addScaledVector(u, -away.dot(u));
    if (away.length() < c.radius + BODY_R + 3) return Infinity;
  }
  return spread;
}

/** the nearest good landing place around direction centre, within reach metres; null if there is none */
export function findLandingSpot(world: WalkWorld, centre: Vector3, spec: ShipSpec, reach = 400): Vector3 | null {
  const u = centre.clone().normalize();
  if (goodSpot(world, u, spec) < Infinity) return u;
  const t1 = new Vector3(1, 0, 0).addScaledVector(u, -u.x);
  if (t1.lengthSq() < 0.1) t1.set(0, 1, 0).addScaledVector(u, -u.y);
  t1.normalize();
  const t2 = new Vector3().crossVectors(u, t1);
  const c = new Vector3();
  // ring by ring outwards; in the first ring with a good place, the flattest one
  for (let r = 15; r <= reach; r += 15) {
    const n = Math.max(8, Math.round((r / 15) * 3));
    let best: Vector3 | null = null, bestSpread = Infinity;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r * 0.37;
      c.copy(u).addScaledVector(t1, (Math.cos(a) * r) / world.radius).addScaledVector(t2, (Math.sin(a) * r) / world.radius).normalize();
      const sp = goodSpot(world, c, spec);
      if (sp < bestSpread) {
        bestSpread = sp;
        best = c.clone();
      }
    }
    if (best) return best;
  }
  return null;
}

/** switches the landing automatic on: aims for a place near where the ship would come to a stop */
function startAuto(s: Ship, world: WalkWorld, spec: ShipSpec, msgs: string[]) {
  up.copy(s.pos).normalize();
  const hv = tmp.copy(s.vel).addScaledVector(up, -s.vel.dot(up));
  const stop = target.copy(s.pos).addScaledVector(hv, hv.length() / spec.flightAccel);
  // near where it would stop, else around the place under it (when it would stop over the sea)
  const spot = findLandingSpot(world, stop, spec) ?? findLandingSpot(world, s.pos, spec);
  if (!spot) {
    msgs.push('Landeautomatik: kein Landeplatz in der Nähe');
    return;
  }
  s.auto = { spot, checked: false };
  s.landing = false;
  s.throttle = 0;
  const far = spot.distanceTo(up) * world.radius;
  msgs.push(`Landeautomatik: Landeplatz in ${far.toFixed(0)} m`);
}

/** the landing automatic for one step: over the ground to the place, down along a cone, then the landing */
function flyAuto(s: Ship, world: WalkWorld, spec: ShipSpec, dt: number, msgs: string[]) {
  const a = s.auto!;
  up.copy(s.pos).normalize();
  const r = s.pos.length();
  // to the place, along the ground
  const h = diff.copy(a.spot).multiplyScalar(r).sub(s.pos);
  h.addScaledVector(up, -h.dot(up));
  const hd = h.length();
  if (!a.checked && hd < 90) {
    // up close the trees around the place are known: check it again, maybe move a little
    a.checked = true;
    const spot = findLandingSpot(world, a.spot, spec, 150);
    if (!spot) {
      s.auto = null;
      msgs.push('Landeautomatik: kein Landeplatz in der Nähe');
      return;
    }
    a.spot.copy(spot);
    h.copy(a.spot).multiplyScalar(r).sub(s.pos);
    h.addScaledVector(up, -h.dot(up));
  }
  const dist = h.length();
  const hs = Math.min(spec.autoSpeed, Math.sqrt(spec.flightAccel * dist), dist * 1.2);
  target.copy(h).multiplyScalar(dist > 1e-6 ? hs / dist : 0);
  // height over the highest ground here and a few seconds ahead
  let floor = surfaceR(world, up);
  for (const t of [1.5, 3, 5]) floor = Math.max(floor, surfaceR(world, d.copy(s.pos).addScaledVector(target, t).normalize()));
  const alt = r - floor;
  // the lowest allowed height: a cone around the place (at most 50 m), and 8 m over it until right above
  const low = dist > 4 ? Math.max(spec.autoClearance, Math.min(50, dist * 0.25)) : 8;
  const vz = alt < low ? Math.min(25, (low - alt) * 1.5) : -Math.min(spec.autoSink, Math.sqrt(spec.flightAccel * (alt - low)));
  target.addScaledVector(up, vz);
  const dv = d.subVectors(target, s.vel), most = spec.flightAccel * dt;
  if (dv.lengthSq() > most * most) dv.setLength(most);
  s.vel.add(dv);
  // level, the nose where it goes
  const hv = tmp.copy(s.vel).addScaledVector(up, -s.vel.dot(up));
  if (hv.length() > 3) s.aim.copy(hv).normalize();
  // fast over the ground the engines swing back, as in flight
  s.mode = hv.length() > spec.hoverMax ? 'flight' : 'hover';
  s.aimPitch = 0;
  attitude(s.aim, up, qt);
  s.q.slerp(qt, 1 - Math.exp(-3 * dt));
  s.bank = s.roll = 0;
  // right above it and slow: down onto the feet
  if (dist < 2 && hv.length() < 1.5 && alt < 14) {
    s.landing = true;
    msgs.push('Landeanflug');
  }
}

/** advances the ship by dt seconds (the game steps at 120 Hz); returns messages for the player */
export function stepShip(s: Ship, inp: ShipInput, world: WalkWorld, spec: ShipSpec, dt: number): string[] {
  const msgs: string[] = [];
  if (s.mode === 'wrecked') return msgs;
  up.copy(s.pos).normalize();

  // the mouse moves the aim; the ship follows it
  if (inp.yaw) s.aim.applyAxisAngle(up, -inp.yaw);
  s.aim.addScaledVector(up, -s.aim.dot(up));
  if (s.aim.lengthSq() < 1e-10) {
    s.aim.set(0, 0, 1).applyQuaternion(s.q);
    s.aim.addScaledVector(up, -s.aim.dot(up));
  }
  s.aim.normalize();
  s.aimPitch = Math.min(1.2, Math.max(-1.2, s.aimPitch + inp.pitch));
  right.crossVectors(s.aim, up);

  if (s.mode === 'landed') {
    s.vel.set(0, 0, 0);
    if (inp.autoLand) msgs.push('Schon gelandet');
    if (inp.land || inp.lift > 0) {
      s.mode = 'hover';
      s.vel.copy(up).multiplyScalar(spec.liftSpeed * 0.5);
      msgs.push('Abgehoben');
    }
    return msgs;
  }

  // the landing automatic: L switches it, anything the pilot does takes over again
  if (s.auto && (inp.autoLand || inp.land || inp.throttle || inp.lift || inp.strafe || inp.brake)) {
    s.auto = null;
    s.landing = false;
    msgs.push('Landeautomatik aus');
    inp = { ...inp, land: false };
  } else if (inp.autoLand) {
    startAuto(s, world, spec, msgs);
  }

  s.throttle = s.auto || inp.brake ? 0 : Math.min(1, Math.max(0, s.throttle + inp.throttle * spec.throttleRate * dt));
  const speedT = s.throttle * spec.maxSpeed * (inp.boost ? spec.boost : 1);
  const clear = gearClearance(s, world);

  if (inp.land) {
    if (s.landing) {
      s.landing = false;
      msgs.push('Landung abgebrochen');
    } else if (s.mode === 'flight' || s.vel.length() > spec.landMaxSpeed || clear > spec.landMaxHeight) {
      msgs.push(`Zum Landen tiefer als ${spec.landMaxHeight} m und langsamer als ${spec.landMaxSpeed} m/s (X bremst)`);
    } else {
      s.landing = true;
      s.throttle = 0;
      msgs.push('Landeanflug');
    }
  }
  if (s.landing && (inp.lift > 0 || inp.throttle > 0)) {
    s.landing = false;
    msgs.push('Landung abgebrochen');
  }

  const was = s.mode;
  s.mode = !s.landing && speedT >= spec.hoverMax ? 'flight' : 'hover';
  // hovering, the mouse only tilts the view; starting to fly must not dive into the ground because of it
  if (was === 'hover' && s.mode === 'flight') s.aimPitch = Math.min(0.35, Math.max(-0.15, s.aimPitch));
  nose.set(0, 0, 1).applyQuaternion(s.q);

  if (s.auto && !s.landing) {
    flyAuto(s, world, spec, dt, msgs);
    if (!s.auto) return msgs;
  } else if (s.mode === 'hover') {
    // level, holding the height; drifts along the aim with the throttle, A/D sideways, Space/C up and down
    target.set(0, 0, 0);
    if (!s.landing && !inp.brake) target.copy(s.aim).multiplyScalar(speedT).addScaledVector(right, inp.strafe * spec.strafeSpeed);
    let vz = s.landing ? -spec.landSpeed : inp.lift * spec.liftSpeed;
    if (!s.landing && clear < 1.5) vz = Math.max(vz, 3);
    target.addScaledVector(up, vz);
    diff.subVectors(target, s.vel);
    const most = spec.hoverAccel * (inp.brake ? 2 : 1) * dt;
    if (diff.lengthSq() > most * most) diff.setLength(most);
    s.vel.add(diff);
    // the hull leans a little into the acceleration, like a drone
    diff.subVectors(target, s.vel).addScaledVector(up, -diff.dot(up));
    sUp.copy(up).addScaledVector(diff, 0.012);
    attitude(s.aim, sUp, qt);
    s.q.slerp(qt, 1 - Math.exp(-4 * dt));
    s.bank = s.roll = 0;
  } else {
    // the nose turns towards the aim, at most turnRate
    want.copy(s.aim).multiplyScalar(Math.cos(s.aimPitch)).addScaledVector(up, Math.sin(s.aimPitch));
    const ang = Math.acos(Math.min(1, Math.max(-1, nose.dot(want))));
    const before = tmp.copy(nose).addScaledVector(up, -nose.dot(up)).clone();
    if (ang > 1e-6) {
      // (slerpQuaternions copies its first argument into this before reading the second: keep them apart)
      qt.setFromUnitVectors(nose, want);
      qd.slerpQuaternions(qi.identity(), qt, Math.min(1, (spec.turnRate * dt) / ang));
      nose.applyQuaternion(qd).normalize();
    }
    // bank into turns (turning right: right wing down), Q and E roll by hand, back to the horizon when let go
    const after = d.copy(nose).addScaledVector(up, -nose.dot(up));
    const turn = before.lengthSq() > 1e-8 && after.lengthSq() > 1e-8 ? -before.normalize().cross(after.normalize()).dot(up) / dt : 0;
    const auto = Math.min(spec.maxBank, Math.max(-spec.maxBank, turn * spec.bankPerTurn));
    if (inp.roll) s.roll = Math.min(Math.PI, Math.max(-Math.PI, s.roll + inp.roll * spec.rollRate * dt));
    else s.roll *= Math.exp(-2 * dt);
    s.bank += (auto + s.roll - s.bank) * (1 - Math.exp(-4 * dt));
    // speed towards the wanted speed, the flight path towards the nose
    let sp = s.vel.length();
    const dv = speedT - sp, most = spec.flightAccel * (inp.boost ? 2 : 1) * dt;
    sp += Math.max(-most, Math.min(most, dv));
    const dir = sp > 0.5 && s.vel.lengthSq() > 1e-6 ? diff.copy(s.vel).normalize() : diff.copy(nose);
    dir.lerp(nose, 1 - Math.exp(-spec.grip * dt)).normalize();
    s.vel.copy(dir).multiplyScalar(sp);
    s.vel.addScaledVector(up, inp.lift * spec.liftSpeed * 1.5 * dt).addScaledVector(right, inp.strafe * spec.strafeSpeed * 1.5 * dt);
    // attitude: nose, with up rolled about it by the bank
    const upPerp = sUp.copy(up).addScaledVector(nose, -up.dot(nose)).normalize();
    const rightN = tmp.crossVectors(nose, upPerp);
    upPerp.multiplyScalar(Math.cos(s.bank)).addScaledVector(rightN, Math.sin(s.bank));
    attitude(nose, upPerp, s.q);
  }

  s.pos.addScaledVector(s.vel, dt);

  // trees and big rocks: the hull is a sphere around its centre
  for (const c of world.colliders) {
    shipPoint(s, 0, CENTRE_Y, 0, target);
    diff.subVectors(target, c.center);
    const dist = diff.length(), reach = c.radius + BODY_R;
    if (dist >= reach || dist < 1e-6) continue;
    diff.divideScalar(dist);
    s.pos.addScaledVector(diff, reach - dist);
    const into = s.vel.dot(diff);
    if (-into > spec.crashSpeed) return wreck(s, msgs);
    if (into < 0) s.vel.addScaledVector(diff, -into * (1 + spec.bounce));
  }

  // the ground and the sea: push the lowest hull point out, bounce
  let pen = 0;
  const deep = sD;
  for (const [x, y, z] of HULL) {
    shipPoint(s, x, y, z, d);
    const r = d.length();
    const p = surfaceR(world, d.divideScalar(r)) - r;
    if (p > pen) {
      pen = p;
      deep.copy(d);
    }
  }
  up.copy(s.pos).normalize();
  if (pen > 0) {
    // how fast into the ground there, across its slope: too fast and the ship is lost
    const n = surfaceNormal(world, deep, sE);
    const into = -s.vel.dot(n);
    if (into > spec.crashSpeed) return wreck(s, msgs);
    s.pos.addScaledVector(up, pen);
    if (into > 0) s.vel.addScaledVector(n, into * (1 + spec.bounce));
    if (!s.landing && s.mode === 'flight' && into > 5) msgs.push('Bodenberührung');
  }

  // touchdown
  if (s.landing && gearClearance(s, world) <= 0.05) {
    const f = footing(s, world);
    if (f.wet || f.spread > spec.landMaxSpread) s.auto = null;
    if (f.wet) {
      s.landing = false;
      s.vel.copy(up).multiplyScalar(3);
      msgs.push('Kein Landeplatz: Wasser');
    } else if (f.spread > spec.landMaxSpread) {
      s.landing = false;
      s.vel.copy(up).multiplyScalar(3);
      msgs.push('Zu steil zum Landen');
    } else {
      settle(s, world);
      msgs.push('Gelandet');
    }
  }
  return msgs;
}

/** the ship breaks up where it is */
function wreck(s: Ship, msgs: string[]): string[] {
  s.mode = 'wrecked';
  s.auto = null;
  s.landing = false;
  s.throttle = 0;
  msgs.push('Absturz');
  return msgs;
}
const sD = new Vector3(), sE = new Vector3();

/** the hull as obstacles for the walker, planet frame */
export function shipColliders(s: Ship): Collider[] {
  return HULL_SPHERES.map(([x, y, z, r]) => ({ center: shipPoint(s, x, y, z, new Vector3()), radius: r }));
}
