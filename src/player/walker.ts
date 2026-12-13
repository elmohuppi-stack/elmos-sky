// Walking in first person on a sphere: a capsule against the height function, gravity towards the centre,
// "up" is away from the centre. Simpler than Oliversum's rigid-body astronaut on purpose: no falling over,
// no jetpack yet. Planet frame, no DOM, no WebGL.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Dir } from '../gen/vec';

export interface Collider {
  /** centre in the planet frame */
  center: Vector3;
  radius: number;
}

export interface WalkWorld {
  radius: number;
  /** surface gravity, m/s² */
  g: number;
  seaLevel: number | null;
  height(d: Dir): number;
  colliders: Collider[];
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
  /** deepest water one can wade into, m */
  wade: 1.0,
  /** stays on the ground when walking down while the ground drops less than this per step, m */
  stick: 0.35,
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
}

export interface WalkInput {
  /** -1..1: right, forward */
  x: number;
  z: number;
  run: boolean;
  jump: boolean;
  /** look changes this step, rad: turn right (+), look up (+) */
  yaw: number;
  pitch: number;
}

export const noWalkInput = (): WalkInput => ({ x: 0, z: 0, run: false, jump: false, yaw: 0, pitch: 0 });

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
  return { pos, vel: new Vector3(), fwd, pitch: 0, onGround: true };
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
  vt.add(diff);
  if (steep) vt.addScaledVector(down, world.g * steep * dt);

  if (w.onGround && input.jump) {
    vr = T.jump;
    w.onGround = false;
  }
  vr -= world.g * dt;
  w.vel.copy(vt).addScaledVector(up, vr);

  prev.copy(w.pos);
  w.pos.addScaledVector(w.vel, dt);

  // deep water is a wall (GDD: shallow shores, deep parts are closed)
  if (world.seaLevel !== null) {
    d.copy(w.pos).normalize();
    if (world.height(d) < world.seaLevel - T.wade) {
      w.pos.copy(prev);
      w.vel.copy(up).multiplyScalar(vr);
    }
  }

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
  vr = w.vel.dot(d);
  if (alt <= 0 || (w.onGround && vr <= 0.01 && alt < T.stick)) {
    w.pos.copy(d).multiplyScalar(ground);
    if (vr < 0) w.vel.addScaledVector(d, -vr);
    w.onGround = true;
  } else {
    w.onGround = false;
  }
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
