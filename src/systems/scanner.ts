// The scanner (GDD, section 4): F sends a pulse, a ring that runs 60 m over the ground; every find it passes
// answers (glow, a tone) and is marked by its kind. Aimed at from close up (under 5 m), holding E for two
// seconds analyses a find; the codex (codex.ts) hears of it over the bus. No DOM, no Three.js scene here.
import { Vector3 } from 'three';
import type { GameBus } from '../core/events';
import type { FindShape } from '../data/types';

/** one point of a find the scanner can hit or aim at; a vein has one per cluster of crystals */
export interface ScanTarget {
  find: string;
  entry: string;
  /** the body it stands on (its id) */
  body: string;
  shape: FindShape;
  /** where it is (planet frame) and how big, metres */
  pos: Vector3;
  radius: number;
  /** how strongly it answers, 0..1: a vein's clusters louder the closer they are to where it leads */
  voice: number;
  /** its number among the targets of its find */
  index: number;
}

export const SCAN = {
  /** reach of the pulse (m) and how fast the ring runs (m/s) */
  range: 60,
  speed: 50,
  /** analysis: from under this distance (m, to the find's surface), aimed within this angle (rad), this long (s) */
  reach: 5,
  cone: (25 * Math.PI) / 180,
  analyseTime: 2,
};

export class Scanner {
  /** the running pulse: where it started and how far the ring has come (m) */
  pulse: { origin: Vector3; r: number } | null = null;
  /** the find being analysed and how far it is (0..1) */
  analysing: ScanTarget | null = null;
  progress = 0;
  /** how far the pulse reaches (m): the station's upgrade makes it longer */
  range = SCAN.range;

  constructor(private bus: GameBus, private targets: () => readonly ScanTarget[]) {}

  /** F: starts a pulse unless one is still running; true if it started */
  fire(origin: Vector3): boolean {
    if (this.pulse) return false;
    this.pulse = { origin: origin.clone(), r: 0 };
    this.bus.emit('scan:pulse', { origin: this.pulse.origin });
    return true;
  }

  /** every frame: the ring runs on and every find it passes answers */
  update(dt: number) {
    const p = this.pulse;
    if (!p) return;
    const from = p.r;
    p.r = Math.min(this.range, p.r + SCAN.speed * dt);
    if (p.r > from) this.bus.emit('scan:ring', { origin: p.origin, from, to: p.r });
    for (const t of this.targets()) {
      const d = t.pos.distanceTo(p.origin) - t.radius;
      if (d >= from && d < p.r) this.bus.emit('scan:hit', { target: t, dist: d });
    }
    if (from >= this.range) this.pulse = null;
  }

  /** stops a pulse (a new planet size, the emergency call) */
  reset() {
    this.pulse = null;
    this.analysing = null;
    this.progress = 0;
  }

  /**
   * the find aimed at: within reach of the body (feet), and nearest to the middle of the view from the
   * camera (eye and forward). In the third person the camera stands behind the figure, so the distance
   * counts from the figure and the angle from the camera.
   */
  aim(body: Vector3, eye: Vector3, fwd: Vector3): ScanTarget | null {
    let best: ScanTarget | null = null, bestAngle = SCAN.cone;
    const to = new Vector3();
    for (const t of this.targets()) {
      if (t.pos.distanceTo(body) - t.radius > SCAN.reach) continue;
      to.subVectors(t.pos, eye);
      const len = to.length();
      // right at a find (its middle within its own size) it counts as aimed at, whichever way one looks
      const angle = len < t.radius ? 0 : Math.acos(Math.min(1, Math.max(-1, to.dot(fwd) / len)));
      // a big find can be aimed at anywhere on it, not only at its middle
      const wide = Math.max(0, angle - Math.atan(t.radius / Math.max(len, 0.01)));
      if (wide < bestAngle) {
        bestAngle = wide;
        best = t;
      }
    }
    return best;
  }

  /**
   * every frame while one may analyse: target is the find aimed at (or null), holding whether E is held.
   * Holding long enough on one find analyses it; letting go or looking away starts again. Returns the progress.
   */
  hold(target: ScanTarget | null, holding: boolean, dt: number): number {
    if (!target || !holding || (this.analysing && this.analysing.find !== target.find)) {
      this.analysing = null;
      this.progress = 0;
      if (!target || !holding) return 0;
    }
    this.analysing = target;
    this.progress = Math.min(1, this.progress + dt / SCAN.analyseTime);
    if (this.progress >= 1) {
      this.bus.emit('analysis:done', { target });
      this.analysing = null;
      this.progress = 0;
      return 1;
    }
    return this.progress;
  }
}
