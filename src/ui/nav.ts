// Marks for the bodies of the home system on screen: the target picked with T or on the map gets a frame
// with name and distance, or an arrow at the edge of the screen when it is out of view. In space the other
// bodies carry faint names, so one can see what is where.
import { type PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { fmtDistance, type NavTarget, surfaceDistance } from '../universe/nav';

interface Mark {
  el: HTMLDivElement;
}

export class NavMarkers {
  private marks = new Map<string, Mark>();
  private arrow: HTMLDivElement;
  private v = new Vector3();
  private qi = new Quaternion();

  constructor(private parent: HTMLElement) {
    this.arrow = document.createElement('div');
    this.arrow.className = 'nav-arrow hidden';
    parent.append(this.arrow);
  }

  private mark(id: string): Mark {
    let m = this.marks.get(id);
    if (!m) {
      const el = document.createElement('div');
      el.className = 'nav-mark';
      this.parent.append(el);
      m = { el };
      this.marks.set(id, m);
    }
    return m;
  }

  /** cam: camera position, q: its turn (both in the frame now); selected: the target or null; names: show the
   *  others too (in space); hide: bodies one is right at, whose mark would sit under one's feet */
  update(camera: PerspectiveCamera, cam: Vector3, q: Quaternion, targets: NavTarget[], selected: string | null, names: boolean, hide: (t: NavTarget) => boolean) {
    this.qi.copy(q).invert();
    let arrowFor: { t: NavTarget; x: number; y: number } | null = null;
    const seen = new Set<string>();
    for (const t of targets) {
      const isSel = t.id === selected;
      if (!(isSel || names) || hide(t)) continue;
      seen.add(t.id);
      const m = this.mark(t.id);
      this.v.copy(t.pos).sub(cam).applyQuaternion(this.qi);
      const behind = this.v.z > -1;
      const p = this.v.clone().applyMatrix4(camera.projectionMatrix);
      const onScreen = !behind && Math.abs(p.x) < 0.97 && Math.abs(p.y) < 0.95;
      if (!onScreen) {
        m.el.style.display = 'none';
        if (isSel) {
          // the arrow at the edge: the direction to it across the screen (behind: mirrored)
          let x = this.v.x, y = this.v.y;
          if (behind && Math.abs(x) + Math.abs(y) < 1e-6) y = -1;
          arrowFor = { t, x, y };
        }
        continue;
      }
      m.el.style.display = '';
      m.el.style.left = `${((p.x + 1) / 2) * innerWidth}px`;
      m.el.style.top = `${((1 - p.y) / 2) * innerHeight}px`;
      m.el.classList.toggle('sel', isSel);
      const dist = fmtDistance(surfaceDistance(t, cam));
      m.el.innerHTML = isSel ? `<span class="box"></span><span class="label">${t.name} · ${dist}</span>` : `<span class="label">${t.name}</span>`;
    }
    for (const [id, m] of this.marks) {
      if (!seen.has(id)) {
        m.el.remove();
        this.marks.delete(id);
      }
    }
    if (arrowFor) {
      const { t, x, y } = arrowFor;
      const ang = Math.atan2(-y, x);
      // on an ellipse just inside the screen
      const rx = innerWidth / 2 - 60, ry = innerHeight / 2 - 60;
      const len = Math.hypot(x / rx, y / ry);
      this.arrow.style.left = `${innerWidth / 2 + x / len}px`;
      this.arrow.style.top = `${innerHeight / 2 - y / len}px`;
      this.arrow.innerHTML = `<span class="tip" style="transform: rotate(${ang}rad)">➤</span><span class="label">${t.name} · ${fmtDistance(surfaceDistance(t, cam))}</span>`;
      this.arrow.classList.remove('hidden');
    } else this.arrow.classList.add('hidden');
  }

  clear() {
    for (const m of this.marks.values()) m.el.remove();
    this.marks.clear();
    this.arrow.classList.add('hidden');
  }
}
