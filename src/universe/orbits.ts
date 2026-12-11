// Where the bodies of the home system are: circles as a function of game time, no simulation
// (TECHNICAL_ARCHITECTURE, 2.2). Everything in the frame of the home planet, whose centre is the origin.
// The home planet's own circle round the sun stands still; day and night turn this frame as a whole for the
// sky (universe/day.ts, Sky.setSpin), not for Pip's circle, which flying needs as it is.
// Presentation and flight targets only, not the height function: sin and cos are fine here.
import { Vector3 } from 'three';
import type { SkyBody, SystemData } from '../data/types';

/** the plane of the home planet's circle round the sun, seen from the home planet */
export interface OrbitFrame {
  /** the sun, home planet frame, metres */
  sun: Vector3;
  /** a: from the sun towards the home planet; b: across, in the same plane; n: the normal */
  a: Vector3;
  b: Vector3;
  n: Vector3;
}

/** sunDir: direction to the sun from the home planet; across: any direction not along it, sets the plane */
export function orbitFrame(sys: SystemData, sunDir: Vector3, across: Vector3): OrbitFrame {
  const s = sunDir.clone().normalize();
  const b = across.clone().addScaledVector(s, -across.dot(s)).normalize();
  return { sun: s.clone().multiplyScalar(sys.sun.distance), a: s.clone().negate(), b, n: new Vector3().crossVectors(s.clone().negate(), b) };
}

/** velocity of a body at game time t (m/s), home planet frame: the derivative of bodyPosition */
export function bodyVelocity(body: SkyBody, f: OrbitFrame, t: number, out: Vector3): Vector3 {
  const w = (2 * Math.PI) / body.period, th = body.phase + w * t;
  const c = Math.cos(th), s = Math.sin(th), ct = Math.cos(body.tilt), st = Math.sin(body.tilt);
  return out.copy(f.a).multiplyScalar(-s).addScaledVector(f.b, c * ct).addScaledVector(f.n, c * st).multiplyScalar(body.orbit * w);
}

/** position of a body at game time t (seconds), home planet frame */
export function bodyPosition(body: SkyBody, f: OrbitFrame, t: number, out: Vector3): Vector3 {
  const th = body.phase + (2 * Math.PI * t) / body.period;
  const c = Math.cos(th), s = Math.sin(th), ct = Math.cos(body.tilt), st = Math.sin(body.tilt);
  out.copy(f.a).multiplyScalar(c).addScaledVector(f.b, s * ct).addScaledVector(f.n, s * st).multiplyScalar(body.orbit);
  if (body.parent === 'sun') out.add(f.sun);
  return out;
}
