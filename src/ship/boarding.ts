// Getting in and out of the ship as a short animation instead of a cut (10.12.2026). Getting in: the canopy
// lifts, the explorer crouches, jumps in a high arc with a twirl into the seat, the ship gives under the
// landing, the canopy closes. Getting out: the canopy lifts, the explorer stands up, jumps out with a twirl,
// lands in a crouch beside the left wing and waves. This only says where the figure is and how it moves at
// each moment, how far the canopy is open and how far the camera has gone from the old view to the new one;
// main.ts draws and sounds it. No DOM, no WebGL.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { AvatarPose } from '../player/avatar';
import type { Walker } from '../player/walker';
import { shipPoint, type Ship } from './flight';
import { SEAT } from './model';

export type BoardingKind = 'in' | 'out';
/** moments for sounds and the ship's springs, each reported once: canopy opens, jump, lands in the seat, lands on
 * the ground, canopy closes */
export type BoardingCue = 'open' | 'hop' | 'seat' | 'touch' | 'close';

/** the times of each part, s */
const TIMES = {
  in: { hop: 0.45, land: 1.2, close: 1.35, shut: 1.8, end: 1.85, wave: 0 },
  out: { hop: 0.55, land: 1.3, close: 1.35, shut: 1.8, end: 2.1, wave: 1.45 },
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const Y = new Vector3(0, 1, 0);

/** the figure's orientation from a walker: looking along its heading, upright on the ground */
export function walkerQuat(w: Walker, out: Quaternion): Quaternion {
  const up = w.pos.clone().normalize();
  const right = new Vector3().crossVectors(w.fwd, up);
  return out.setFromRotationMatrix(new Matrix4().makeBasis(right, up, w.fwd.clone().negate()));
}

/** the figure's orientation in the seat: facing the nose */
export function seatQuat(s: Ship, out: Quaternion): Quaternion {
  return out.copy(s.q).multiply(new Quaternion().setFromAxisAngle(Y, Math.PI));
}

export class Boarding {
  t = 0;
  private times: (typeof TIMES)['in'];
  private from = new Vector3();
  private to = new Vector3();
  private qFrom = new Quaternion();
  private qTo = new Quaternion();
  /** how high the arc goes over the straight line, m */
  private lift: number;
  private pos = new Vector3();
  private q = new Quaternion();
  private vel = new Vector3();
  private fired = new Set<BoardingCue>();

  /** for 'out' the walker already stands where the jump ends */
  constructor(readonly kind: BoardingKind, ship: Ship, walker: Walker) {
    this.times = TIMES[kind];
    const seat = shipPoint(ship, SEAT.x, SEAT.y, SEAT.z, new Vector3());
    const qSeat = seatQuat(ship, new Quaternion()), qWalk = walkerQuat(walker, new Quaternion());
    if (kind === 'in') {
      this.from.copy(walker.pos);
      this.to.copy(seat);
      this.qFrom.copy(qWalk);
      this.qTo.copy(qSeat);
    } else {
      this.from.copy(seat);
      this.to.copy(walker.pos);
      this.qFrom.copy(qSeat);
      this.qTo.copy(qWalk);
    }
    this.lift = 1.6 + 0.5 * Math.abs(this.to.length() - this.from.length());
    this.place();
  }

  get done() {
    return this.t >= this.times.end;
  }

  /** getting out, the figure has landed: moving may cut the wave short */
  get canSkip() {
    return this.kind === 'out' && this.t > this.times.land + 0.25;
  }

  finish() {
    this.t = this.times.end;
  }

  /** the figure sits in the ship now (the ship's face is awake) */
  get seated() {
    return this.kind === 'in' ? this.t >= this.times.land : this.t < this.times.hop;
  }

  /** 0 shut .. 1 open */
  get canopy() {
    const { hop, close, shut } = this.times;
    return smooth(0, hop, this.t) * (1 - smooth(close, shut, this.t));
  }

  /** 0 the old view .. 1 the new one */
  get camBlend() {
    return smooth(0.15, this.times.land + 0.35, this.t);
  }

  /** advance; returns the moments passed */
  update(dt: number): BoardingCue[] {
    const before = this.pos.clone();
    this.t = Math.min(this.times.end, this.t + dt);
    this.place();
    if (dt > 0) this.vel.copy(this.pos).sub(before).divideScalar(dt);
    const cues: BoardingCue[] = [];
    const at = (cue: BoardingCue, time: number) => {
      if (this.t >= time && !this.fired.has(cue)) {
        this.fired.add(cue);
        cues.push(cue);
      }
    };
    at('open', 0);
    at('hop', this.times.hop);
    at(this.kind === 'in' ? 'seat' : 'touch', this.times.land);
    at('close', this.times.close);
    return cues;
  }

  /** where the figure is: before the jump at the start, then an arc with a twirl, then at the end */
  private place() {
    const { hop, land } = this.times;
    const u = clamp01((this.t - hop) / (land - hop));
    // along the way at an even pace, a parabola over it
    const r = this.from.length() + (this.to.length() - this.from.length()) * u + 4 * this.lift * u * (1 - u);
    this.pos.copy(this.from).lerp(this.to, u).normalize().multiplyScalar(r);
    const turn = smooth(0, 1, u);
    this.q.copy(this.qFrom).slerp(this.qTo, turn).multiply(new Quaternion().setFromAxisAngle(Y, turn * Math.PI * 2));
  }

  pose(): AvatarPose {
    const { hop, land, wave, end } = this.times;
    const t = this.t;
    const flying = t > hop && t < land;
    // crouch before the jump, and land in one
    const before = t < hop ? smooth(hop - 0.3, hop - 0.05, t) : 0;
    const after = t >= land ? 1 - smooth(land, land + 0.35, t) : 0;
    return {
      pos: this.pos,
      q: this.q,
      vel: this.vel,
      pitch: 0,
      speed: 0,
      airborne: flying,
      sitting: this.kind === 'in' ? t >= land : t < hop - 0.3,
      crouch: Math.max(before, after * 0.9),
      wave: wave ? smooth(wave, wave + 0.15, t) * (1 - smooth(end - 0.15, end, t)) : 0,
    };
  }
}
