// Marks over what the scan pulse hit (GDD, section 4): "Unbekannt" with its kind, or its name once it is in
// the codex, and the distance. One mark per find, at the point the ring reached first; they fade after a while.
import { type PerspectiveCamera, Quaternion, Vector3 } from 'three';

const SHOW = 9;

interface Mark {
  el: HTMLDivElement;
  pos: Vector3;
  until: number;
}

export class ScanMarkers {
  private marks = new Map<string, Mark>();
  private v = new Vector3();
  private qi = new Quaternion();

  constructor(private parent: HTMLElement) {}

  /** the pulse hit a find at pos (planet frame); now in seconds */
  mark(find: string, pos: Vector3, now: number) {
    let m = this.marks.get(find);
    if (!m) {
      const el = document.createElement('div');
      el.className = 'scan-mark';
      this.parent.append(el);
      m = { el, pos: pos.clone(), until: 0 };
      this.marks.set(find, m);
    } else if (m.until < now) m.pos.copy(pos);
    m.until = now + SHOW;
  }

  /** every frame after the camera is placed: cam is its position in the planet frame; label says what to write */
  update(camera: PerspectiveCamera, cam: Vector3, q: Quaternion, now: number, label: (find: string) => { text: string; known: boolean }) {
    this.qi.copy(q).invert();
    for (const [find, m] of this.marks) {
      const left = m.until - now;
      if (left <= 0) {
        m.el.remove();
        this.marks.delete(find);
        continue;
      }
      const dist = m.pos.distanceTo(cam);
      this.v.copy(m.pos).sub(cam).applyQuaternion(this.qi);
      if (this.v.z > -0.5) {
        m.el.style.display = 'none';
        continue;
      }
      this.v.applyMatrix4(camera.projectionMatrix);
      const l = label(find);
      m.el.style.display = '';
      m.el.style.left = `${((this.v.x + 1) / 2) * innerWidth}px`;
      m.el.style.top = `${((1 - this.v.y) / 2) * innerHeight}px`;
      m.el.style.opacity = String(Math.min(1, left));
      m.el.textContent = `${l.text} · ${dist.toFixed(0)} m`;
      m.el.classList.toggle('known', l.known);
    }
  }

  clear() {
    for (const m of this.marks.values()) m.el.remove();
    this.marks.clear();
  }
}
