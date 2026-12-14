// The three views on foot, switched with V: first person (through the visor), third person (behind and
// above, the mouse turns the figure and swings the camera up and down) and second person (in front,
// looking at the figure). The camera never goes below the ground or the sea.
import { Matrix4, Quaternion, Vector3 } from 'three';
import { eyePos, lookQuat, type Shell, type WalkWorld, type Walker } from './walker';

export type View = 'first' | 'third' | 'second';

/** the camera keeps this far in front of a dome's wall, m */
const WALL_MARGIN = 0.3;

export const VIEW_LABEL: Record<View, string> = { first: '1. Person', third: '3. Person', second: '2. Person' };
const ORDER: View[] = ['third', 'first', 'second'];

const up = new Vector3(), head = new Vector3(), target = new Vector3(), d = new Vector3(), m = new Matrix4();
const sd = new Vector3(), sf = new Vector3(), sp = new Vector3(), sh = new Vector3();

/**
 * pulls the camera back along the line from the head, where that line runs into a dome's stone: the opening
 * (a wedge round its open direction, and the lower half is not stone) lets the view through, the rest does not
 */
export function pullBehindShells(head: Vector3, cam: Vector3, shells: Shell[]) {
  sd.copy(cam).sub(head);
  const len = sd.length();
  if (len < 1e-6) return;
  for (const s of shells) {
    sf.copy(head).sub(s.center);
    const a = sd.dot(sd), b = 2 * sf.dot(sd), c = sf.dot(sf) - s.radius * s.radius;
    const disc = b * b - 4 * a * c;
    if (disc < 0) continue;
    const r = Math.sqrt(disc);
    // the two crossings of the sphere, first one first
    for (const t of [(-b - r) / (2 * a), (-b + r) / (2 * a)]) {
      if (t < 0 || t > 1) continue;
      sp.copy(head).addScaledVector(sd, t).sub(s.center);
      const height = sp.dot(s.up);
      if (height < 0) continue;
      sh.copy(sp).addScaledVector(s.up, -height);
      const hl = sh.length();
      if (hl > 1e-9 && sh.dot(s.open) >= hl * s.openCos) continue;
      cam.copy(head).addScaledVector(sd, Math.max(0, t - WALL_MARGIN / len));
      return;
    }
  }
}

export class Views {
  view: View = 'third';
  /** distance of the camera in third and second person, m */
  dist = 4.5;

  next() {
    this.view = ORDER[(ORDER.indexOf(this.view) + 1) % ORDER.length];
  }

  /** mouse wheel: pixels of scrolling, positive away */
  zoom(delta: number) {
    this.dist = Math.min(14, Math.max(1.6, this.dist * (1 + delta * 0.0015)));
  }

  /** camera position (planet frame) and orientation for the current view */
  place(w: Walker, world: WalkWorld, pos: Vector3, quat: Quaternion) {
    if (this.view === 'first') {
      eyePos(w, pos);
      lookQuat(w, quat);
      return;
    }
    up.copy(w.pos).normalize();
    head.copy(w.pos).addScaledVector(up, 1.55);
    const third = this.view === 'third';
    // elevation of the camera over the head: looking up lowers it, looking down raises it
    const e = third ? Math.min(1.35, Math.max(-0.35, 0.3 - w.pitch)) : Math.min(1.2, Math.max(-0.3, 0.12 - w.pitch * 0.8));
    const along = third ? -1 : 1;
    pos.copy(head).addScaledVector(w.fwd, along * Math.cos(e) * this.dist).addScaledVector(up, Math.sin(e) * this.dist);
    // keep it over the ground and the sea
    d.copy(pos).normalize();
    const floor = world.radius + Math.max(world.height(d), world.seaLevel ?? -Infinity) + 0.4;
    if (pos.length() < floor) pos.copy(d).multiplyScalar(floor);
    // and not behind the wall of a cave: it comes in front of it
    if (world.shells) pullBehindShells(head, pos, world.shells);
    target.copy(head).addScaledVector(up, third ? 0.25 : 0);
    m.lookAt(pos, target, up);
    quat.setFromRotationMatrix(m);
  }
}
