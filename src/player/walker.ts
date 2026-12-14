// Walking in first person on a sphere: a capsule against the height function, gravity towards the centre,
// "up" is away from the centre. Simpler than Oliversum's rigid-body astronaut on purpose: no falling over.
// Below the sea surface the walker swims (Phase 5b): no gravity, buoyancy, the look steers up and down.
// Planet frame, no DOM, no WebGL.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Dir } from '../gen/vec';

export interface Collider {
  /** centre in the planet frame */
  center: Vector3;
  radius: number;
}

/** a dome of stone (a cave): the camera stays outside its wall, but may look through the opening */
export interface Shell {
  /** centre in the planet frame */
  center: Vector3;
  radius: number;
  /** the dome's up (planet frame, unit): only the half above it is stone */
  up: Vector3;
  /** horizontal direction of the opening (planet frame, unit) and the cosine of its half angle */
  open: Vector3;
  openCos: number;
}

export interface WalkWorld {
  radius: number;
  /** surface gravity, m/s² */
  g: number;
  seaLevel: number | null;
  height(d: Dir): number;
  colliders: Collider[];
  /** domes the camera must not look through (Phase 5, the cave) */
  shells?: Shell[];
}

/** tuning; the debug panel changes these at runtime */
export const WALK = {
  /** eye height over the feet, m */
  eye: 1.65,
  /** walking and running speed, m/s (GDD: 4 and 7) */
  walk: 4,
  run: 7,
  /** how fast A and D (or the arrow keys) turn the figure on foot, rad/s */
  turn: 2.4,
  /** speed of a jump straight up, m/s: about 1 m high on Mira */
  jump: 4.2,
  /** how fast the feet reach the wanted speed on the ground and in the air, m/s² */
  accel: 30,
  airAccel: 4,
  /** slides down and cannot walk up slopes steeper than this, rad (about 45°) */
  maxSlope: 0.79,
  /** radius of the capsule, m */
  radius: 0.35,
  /** swimming (feet below the surface): speed of swimming and of swimming fast, m/s */
  swim: 2.6,
  swimRun: 3.6,
  /** how fast a swimmer reaches the wanted velocity in the water, m/s² */
  swimAccel: 10,
  /** rising with jump (Space) or sinking with dive (C), m/s; the most a swimmer floats up or down by itself, too */
  swimRise: 2,
  /** stays on the ground when walking down while the ground drops less than this per step, m */
  stick: 0.35,
  /** jetpack: a short burst in the air while jump is held (GDD, section 12); m/s² of thrust */
  jetAccel: 16,
  /** seconds of burst a full tank gives */
  jetFuel: 1.2,
  /** seconds of burst regained per second on the ground */
  jetRefill: 1.5,
  /** the burst waits this long after leaving the ground, so the jump itself stays as it was, s */
  jetDelay: 0.25,
  /** on a slope steeper than maxSlope the feet slide; the slide speeds up to this, m/s */
  slideMax: 12,
};

export interface Walker {
  /** feet, planet frame */
  pos: Vector3;
  vel: Vector3;
  /** heading, a unit vector along the ground */
  fwd: Vector3;
  /** looking up (+) or down, rad */
  pitch: number;
  onGround: boolean;
  /** the feet are below the sea surface: the walker swims or wades (set by stepWalker) */
  wet: boolean;
  /** seconds since the feet left the ground */
  airTime: number;
  /** jetpack tank, seconds of burst left */
  fuel: number;
}

export interface WalkInput {
  /** -1..1: right, forward */
  x: number;
  z: number;
  run: boolean;
  jump: boolean;
  /** dive (C): sinks in the water, nothing on land */
  dive: boolean;
  /** look changes this step, rad: turn right (+), look up (+) */
  yaw: number;
  pitch: number;
}

export const noWalkInput = (): WalkInput => ({ x: 0, z: 0, run: false, jump: false, dive: false, yaw: 0, pitch: 0 });

const up = new Vector3(), right = new Vector3(), wish = new Vector3(), vt = new Vector3(), diff = new Vector3();
const n = new Vector3(), down = new Vector3(), prev = new Vector3(), d = new Vector3(), a = new Vector3(), b = new Vector3();
const seg = new Vector3(), delta = new Vector3(), t1 = new Vector3(), t2 = new Vector3();

/** a walker standing on the ground in direction dir, looking along facing (projected onto the ground) */
export function newWalker(world: WalkWorld, dir: Dir, facing?: Vector3): Walker {
  const u = new Vector3(dir.x, dir.y, dir.z).normalize();
  const pos = u.clone().multiplyScalar(world.radius + world.height(u));
  const fwd = (facing?.clone() ?? new Vector3(0, 1, 0)).addScaledVector(u, -(facing ?? new Vector3(0, 1, 0)).dot(u));
  if (fwd.lengthSq() < 1e-8) fwd.set(1, 0, 0).addScaledVector(u, -u.x);
  fwd.normalize();
  return { pos, vel: new Vector3(), fwd, pitch: 0, onGround: true, wet: false, airTime: 0, fuel: WALK.jetFuel };
}

/** outward ground normal from central differences about 1 m wide */
export function groundNormal(world: WalkWorld, dir: Vector3, out: Vector3): Vector3 {
  t1.set(0, 1, 0);
  if (Math.abs(dir.y) > 0.9) t1.set(1, 0, 0);
  t1.cross(dir).normalize();
  t2.crossVectors(dir, t1);
  const e = 0.5 / world.radius;
  const at = (v: Vector3) => v.normalize().multiplyScalar(world.radius + world.height(v));
  a.copy(dir).addScaledVector(t1, e);
  b.copy(dir).addScaledVector(t1, -e);
  const du = at(a).sub(at(b)).clone();
  a.copy(dir).addScaledVector(t2, e);
  b.copy(dir).addScaledVector(t2, -e);
  const dw = at(a).sub(at(b));
  out.crossVectors(du, dw).normalize();
  if (out.dot(dir) < 0) out.negate();
  return out;
}

/** advances the walker by dt seconds; keep dt small (the game steps at 120 Hz) */
export function stepWalker(w: Walker, input: WalkInput, world: WalkWorld, dt: number, T = WALK) {
  up.copy(w.pos).normalize();

  // looking around
  if (input.yaw) w.fwd.applyAxisAngle(up, -input.yaw);
  w.pitch = Math.min(1.5, Math.max(-1.5, w.pitch + input.pitch));
  w.fwd.addScaledVector(up, -w.fwd.dot(up)).normalize();
  right.crossVectors(w.fwd, up);

  // feet below the surface: swimming (or wading on the bottom), else walking and falling
  const sea = world.seaLevel === null ? null : world.radius + world.seaLevel;
  w.wet = sea !== null && w.pos.length() < sea;
  if (w.wet && sea !== null) swimVelocity(w, input, dt, T);
  else walkVelocity(w, input, world, dt, T);

  prev.copy(w.pos);
  w.pos.addScaledVector(w.vel, dt);

  // simple obstacles: spheres against the body from knees to head
  for (const c of world.colliders) {
    up.copy(w.pos).normalize();
    seg.copy(c.center).sub(w.pos);
    const along = Math.min(1.5, Math.max(0.3, seg.dot(up)));
    delta.copy(w.pos).addScaledVector(up, along).sub(c.center);
    const dist = delta.length(), reach = c.radius + T.radius;
    if (dist >= reach) continue;
    delta.addScaledVector(up, -delta.dot(up));
    if (delta.lengthSq() < 1e-10) delta.copy(w.fwd).negate();
    delta.normalize();
    w.pos.addScaledVector(delta, reach - dist);
    const into = w.vel.dot(delta);
    if (into < 0) w.vel.addScaledVector(delta, -into);
  }

  // the ground
  d.copy(w.pos).normalize();
  const ground = world.radius + world.height(d);
  const alt = w.pos.length() - ground;
  let vr = w.vel.dot(d);
  if (alt <= 0 || (w.onGround && vr <= 0.01 && alt < T.stick)) {
    w.pos.copy(d).multiplyScalar(ground);
    if (vr < 0) w.vel.addScaledVector(d, -vr);
    w.onGround = true;
  } else {
    w.onGround = false;
  }
  if (w.onGround) {
    w.airTime = 0;
    w.fuel = Math.min(T.jetFuel, w.fuel + T.jetRefill * dt);
  } else {
    w.airTime += dt;
  }
}

/** on land (and in the air): the feet walk, gravity pulls down, jump and the jetpack */
function walkVelocity(w: Walker, input: WalkInput, world: WalkWorld, dt: number, T: typeof WALK) {
  // the speed the feet want
  wish.set(0, 0, 0).addScaledVector(w.fwd, input.z).addScaledVector(right, input.x);
  if (wish.lengthSq() > 1) wish.normalize();
  wish.multiplyScalar(input.run ? T.run : T.walk);

  let steep = 0;
  if (w.onGround) {
    groundNormal(world, d.copy(up), n);
    const cos = Math.min(1, n.dot(up));
    const slope = Math.acos(cos);
    if (slope > T.maxSlope) {
      // downhill, along the ground
      down.copy(n).addScaledVector(up, -cos).normalize();
      const into = wish.dot(down);
      if (into < 0) wish.addScaledVector(down, -into);
      steep = Math.sin(slope);
    }
  }

  let vr = w.vel.dot(up);
  vt.copy(w.vel).addScaledVector(up, -vr);
  diff.subVectors(wish, vt);
  const most = (w.onGround ? T.accel : T.airAccel) * dt;
  if (diff.lengthSq() > most * most) diff.setLength(most);
  // on a steep slope the feet do not brake the slide: only gravity changes it, up to slideMax
  if (steep) {
    diff.addScaledVector(down, -diff.dot(down));
    vt.add(diff);
    if (vt.dot(down) < T.slideMax) vt.addScaledVector(down, world.g * steep * dt);
  } else {
    vt.add(diff);
  }

  if (w.onGround && input.jump) {
    vr = T.jump;
    w.onGround = false;
  }
  // jetpack: while jump is held in the air, a short burst of thrust; the tank refills on the ground
  let thrust = 0;
  if (!w.onGround && input.jump && w.airTime > T.jetDelay && w.fuel > 0) {
    thrust = T.jetAccel;
    w.fuel = Math.max(0, w.fuel - dt);
  }
  vr += (thrust - world.g) * dt;
  w.vel.copy(vt).addScaledVector(up, vr);
}

/** below the surface: no gravity, no buoyancy. The feet swim where the look points (up and down with the pitch);
 * jump rises and dive sinks, and without a key the swimmer keeps the depth it has. On the bottom the feet walk in
 * the water at swimming speed */
function swimVelocity(w: Walker, input: WalkInput, dt: number, T: typeof WALK) {
  const p = w.onGround ? 0 : w.pitch;
  wish.set(0, 0, 0).addScaledVector(w.fwd, input.z * Math.cos(p)).addScaledVector(up, input.z * Math.sin(p)).addScaledVector(right, input.x);
  if (wish.lengthSq() > 1) wish.normalize();
  wish.multiplyScalar(input.run ? T.swimRun : T.swim);

  let rise = 0;
  if (input.jump) rise = T.swimRise;
  else if (input.dive) rise = -T.swimRise;

  diff.copy(wish).addScaledVector(up, rise).sub(w.vel);
  const most = T.swimAccel * dt;
  if (diff.lengthSq() > most * most) diff.setLength(most);
  w.vel.add(diff);
}

/** eye position, planet frame */
export function eyePos(w: Walker, out: Vector3, T = WALK): Vector3 {
  return out.copy(w.pos).normalize().multiplyScalar(T.eye).add(w.pos);
}

const m = new Matrix4(), qp = new Quaternion(), xAxis = new Vector3(1, 0, 0), back = new Vector3(), u2 = new Vector3(), r2 = new Vector3();

/** camera orientation: looking along fwd, tilted by pitch */
export function lookQuat(w: Walker, out: Quaternion): Quaternion {
  u2.copy(w.pos).normalize();
  back.copy(w.fwd).negate();
  r2.crossVectors(w.fwd, u2);
  m.makeBasis(r2, u2, back);
  out.setFromRotationMatrix(m);
  return out.multiply(qp.setFromAxisAngle(xAxis, w.pitch));
}

/** latitude and longitude in degrees, for display only */
export function latLon(p: Vector3): { lat: number; lon: number } {
  const l = p.length();
  return { lat: (Math.asin(p.y / l) * 180) / Math.PI, lon: (Math.atan2(p.x, p.z) * 180) / Math.PI };
}
