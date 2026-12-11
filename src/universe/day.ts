// Day and night on the home planet (ROADMAP phase 3). In the planet's frame the ground stands still and the
// sky turns (TECHNICAL_ARCHITECTURE, 2.2): the sun, the far planets and the stars go round an axis through
// the planet. Pip's circle does not turn with them, so flying and the change of frames stay as they were;
// Pip just keeps its own slow pace across the sky.
//
// The axis is chosen from the crash site: it stands at the given latitude there, with north along `side`,
// and the afternoon light of the start lies on the sun's path. The clock is the crash site's sun time: 12:00
// is when the sun stands highest there. Hours pass faster while it is night where the player is.
// Presentation only: sin and cos are fine here, and the time of day does not touch the physics.
import { Quaternion, Vector3 } from 'three';
import type { SystemData } from '../data/types';

export class Day {
  /** the axis the sky turns round, home planet frame */
  readonly axis: Vector3;
  /** phase of the day: 0 midnight, 0.5 noon (at the crash site) */
  phase: number;
  /** the sun's angle off the noon meridian at the start light, about the axis */
  private h0: number;
  /** +1 or -1: which way about the axis the sky turns */
  private turn: number;
  /** the sky's turn now, and the direction to the sun it gives */
  readonly spin = new Quaternion();
  readonly sunDir = new Vector3();

  /** up: the crash site; side: north there; sun0: the direction to the sun at the start (afternoon) */
  constructor(private sys: SystemData, up: Vector3, side: Vector3, private sun0: Vector3) {
    const lat = (sys.day.latitude * Math.PI) / 180;
    this.axis = up.clone().multiplyScalar(Math.sin(lat)).addScaledVector(side, Math.cos(lat)).normalize();
    // the sun's angle from the meridian (the crash site's plane through the axis), signed about the axis
    const flat = (v: Vector3) => v.clone().addScaledVector(this.axis, -v.dot(this.axis)).normalize();
    const u = flat(up), p = flat(sun0);
    this.h0 = Math.atan2(new Vector3().crossVectors(u, p).dot(this.axis), u.dot(p));
    // in the afternoon the sun moves away from the meridian: on the side it is on already
    this.turn = this.h0 >= 0 ? 1 : -1;
    this.phase = 0.5 + Math.abs(this.h0) / (2 * Math.PI);
    this.update();
  }

  /** the sun's height over the axis' equator, degrees (positive: days longer than nights at the crash site) */
  get declination() {
    return (Math.asin(this.sun0.clone().normalize().dot(this.axis)) * 180) / Math.PI;
  }

  /** hours on the crash site's sun clock, 0..24 */
  get hours() {
    return this.phase * 24;
  }

  /** jumps to an hour (screenshots, the debug panel) */
  setHour(h: number) {
    this.phase = (((h / 24) % 1) + 1) % 1;
    this.update();
  }

  /** dt seconds of game time pass; up: where the player is, whose night passes faster */
  advance(dt: number, up: Vector3) {
    const el = up.dot(this.sunDir);
    // night from 3° under the horizon, day from 3° over it
    const night = Math.min(1, Math.max(0, (0.05 - el) / 0.1));
    const perHour = this.sys.day.dayHour + (this.sys.day.nightHour - this.sys.day.dayHour) * night;
    this.phase += dt / (perHour * 24);
    this.phase -= Math.floor(this.phase);
    this.update();
  }

  private update() {
    const h = this.turn * 2 * Math.PI * (this.phase - 0.5);
    this.spin.setFromAxisAngle(this.axis, h - this.h0);
    this.sunDir.copy(this.sun0).applyQuaternion(this.spin).normalize();
  }
}
