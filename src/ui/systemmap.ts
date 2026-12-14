// The system map (M): the home system from above, the sun in the middle, the planets on their circles, and
// beside it Mira's neighbourhood with Pip, where the whole system's scale would show nothing. The ship is a
// small arrowhead. The mouse moves a pointer over the map (the pointer stays locked to the game), a click or
// T picks the body under it as the target; the arrow keys step through the list. While the map is open the
// game takes no other keys (main.ts), the ship flies on.
import { Vector3 } from 'three';
import type { OrbitFrame } from '../universe/orbits';
import { fmtDistance, fmtDuration } from '../universe/nav';

export interface MapBody {
  id: string;
  name: string;
  kind: 'planet' | 'moon';
  radius: number;
  /** centre, home planet frame without the day's turn (the planets' circles stand still in it) */
  pos: Vector3;
  /** circle it runs on round the sun, or round its planet (moons), m; 0: the home planet's own place */
  orbit: number;
  color: number;
  landable: boolean;
  /** from the ship: distance to the surface, m, and time there at the speed now (null: not closing on it) */
  dist: number;
  /** the ship (or walker) is at it: on the ground or low over it */
  here: boolean;
  eta: number | null;
}

/** the id of the landing platform's row in the list: picked, it is a fast trip there (main.ts) */
export const PLATFORM_ID = 'platform';

export interface MapState {
  bodies: MapBody[];
  /** the landing platform on a body, when one stands: a row of the list, a place to jump to */
  platform: { name: string } | null;
  /** the ship (or the walker), same frame as the bodies, and where it heads */
  ship: Vector3;
  heading: Vector3;
  selected: string | null;
}

const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
/** how far it is, or 'hier' when one is at it */
const where = (b: MapBody) => (b.here ? 'hier' : fmtDistance(b.dist));

export class SystemMap {
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private list: HTMLDivElement;
  open = false;
  /** the pointer on the canvas, CSS pixels */
  private cx = 0;
  private cy = 0;
  /** what is under the pointer (or stepped to with the arrow keys) */
  hover: string | null = null;
  /** where each body was drawn last, for the pointer */
  private spots: { id: string; x: number; y: number }[] = [];
  private order: string[] = [];

  constructor(parent: HTMLElement, private frame: OrbitFrame) {
    this.el = document.createElement('div');
    this.el.id = 'sysmap';
    this.el.className = 'hidden';
    const card = document.createElement('div');
    card.className = 'sysmap-card';
    this.canvas = document.createElement('canvas');
    this.list = document.createElement('div');
    this.list.className = 'sysmap-list';
    card.append(this.canvas, this.list);
    this.el.append(card);
    parent.append(this.el);
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) {
      const r = this.canvas.getBoundingClientRect();
      this.cx = r.width / 2;
      this.cy = r.height / 2;
      this.hover = null;
    }
  }

  /** mouse movement while the map is open, pixels */
  move(dx: number, dy: number) {
    const r = this.canvas.getBoundingClientRect();
    this.cx = Math.max(0, Math.min(r.width, this.cx + dx));
    this.cy = Math.max(0, Math.min(r.height, this.cy + dy));
    let best: string | null = null, bestD = 28;
    for (const s of this.spots) {
      const d = Math.hypot(s.x - this.cx, s.y - this.cy);
      if (d < bestD) {
        bestD = d;
        best = s.id;
      }
    }
    if (dx || dy) this.hover = best;
  }

  /** the arrow keys: the next or previous body in the list */
  step(dir: number) {
    if (!this.order.length) return;
    const i = this.order.indexOf(this.hover ?? '');
    this.hover = this.order[(i + dir + this.order.length) % this.order.length];
  }

  draw(st: MapState) {
    const cv = this.canvas, dpr = Math.min(devicePixelRatio, 2);
    const r = cv.getBoundingClientRect();
    if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) {
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
    }
    const g = cv.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, r.width, r.height);
    this.spots = [];
    const f = this.frame;
    // map axes: b to the right, a (from the sun towards the home planet) up
    const flat = (v: Vector3) => ({ x: v.dot(f.b), y: v.dot(f.a) });

    // --- the whole system, left: the sun in the middle
    const W = r.width, H = r.height;
    const insetW = Math.min(W * 0.36, H * 0.62);
    const sysW = W - insetW - 16;
    const scx = sysW / 2, scy = H / 2;
    const reach = Math.max(...st.bodies.map((b) => (b.kind === 'planet' ? b.pos.clone().sub(f.sun).length() : 0))) * 1.08;
    const k = (Math.min(sysW, H) / 2 - 18) / reach;
    const sysPt = (v: Vector3) => {
      const p = flat(v.clone().sub(f.sun));
      return { x: scx + p.x * k, y: scy - p.y * k };
    };
    g.fillStyle = 'rgba(255, 236, 190, 0.95)';
    g.beginPath();
    g.arc(scx, scy, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 220, 160, 0.15)';
    g.beginPath();
    g.arc(scx, scy, 16, 0, Math.PI * 2);
    g.fill();
    g.font = '12px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(255, 236, 190, 0.7)';
    g.fillText('Sonne', scx, scy + 30);

    const mark = (id: string, x: number, y: number, size: number, color: number, name: string, sub: string) => {
      const sel = id === st.selected, hov = id === this.hover;
      g.lineWidth = 1;
      g.strokeStyle = 'rgba(190, 225, 255, 0.0)';
      g.fillStyle = css(color);
      g.beginPath();
      g.arc(x, y, size, 0, Math.PI * 2);
      g.fill();
      if (sel || hov) {
        g.strokeStyle = sel ? '#8ff0ff' : 'rgba(234, 242, 250, 0.7)';
        g.lineWidth = sel ? 2 : 1;
        g.beginPath();
        g.arc(x, y, size + 6, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = sel ? '#8ff0ff' : '#eaf2fa';
      g.font = `${sel ? 600 : 500} 13px ui-sans-serif, system-ui, sans-serif`;
      g.fillText(name, x, y - size - 10);
      g.fillStyle = '#9fb3c6';
      g.font = '11px ui-sans-serif, system-ui, sans-serif';
      g.fillText(sub, x, y + size + 16);
      this.spots.push({ id, x, y });
    };

    const home = st.bodies.find((b) => b.orbit === 0)!;
    for (const b of st.bodies) {
      if (b.kind !== 'planet') continue;
      // its circle round the sun (the home planet's own too)
      g.strokeStyle = 'rgba(190, 225, 255, 0.16)';
      g.lineWidth = 1;
      g.beginPath();
      g.arc(scx, scy, b.pos.clone().sub(f.sun).length() * k, 0, Math.PI * 2);
      g.stroke();
    }
    for (const b of st.bodies) {
      if (b.kind !== 'planet') continue;
      const p = sysPt(b.pos);
      mark(b.id, p.x, p.y, 4 + b.radius / 1000, b.color, b.name, where(b));
    }
    // the ship in the whole system: only when it is away from the home planet, else it sits on it
    const shipFromHome = st.ship.distanceTo(home.pos);
    if (shipFromHome > reach * 0.01) this.ship(g, sysPt(st.ship), flat(st.heading));

    // --- the home planet's neighbourhood, right: the home planet in the middle, its moons on their circles
    const ix0 = W - insetW, iy0 = (H - insetW) / 2, ic = { x: ix0 + insetW / 2, y: iy0 + insetW / 2 };
    g.strokeStyle = 'rgba(190, 225, 255, 0.25)';
    g.fillStyle = 'rgba(10, 20, 32, 0.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.roundRect(ix0, iy0, insetW, insetW, 10);
    g.fill();
    g.stroke();
    g.fillStyle = '#9fb3c6';
    g.textAlign = 'left';
    g.font = '11px ui-sans-serif, system-ui, sans-serif';
    g.fillText(`Um ${home.name}`, ix0 + 10, iy0 + 18);
    g.textAlign = 'center';
    const moons = st.bodies.filter((b) => b.kind === 'moon');
    const ireach = Math.max(home.radius * 2, ...moons.map((m) => m.orbit)) * 1.3;
    const ik = (insetW / 2 - 14) / ireach;
    const inPt = (v: Vector3) => {
      const p = flat(v.clone().sub(home.pos));
      return { x: ic.x + p.x * ik, y: ic.y - p.y * ik };
    };
    for (const m of moons) {
      g.strokeStyle = 'rgba(190, 225, 255, 0.16)';
      g.beginPath();
      g.arc(ic.x, ic.y, m.orbit * ik, 0, Math.PI * 2);
      g.stroke();
    }
    // the home planet at its true size here
    g.fillStyle = css(home.color);
    g.globalAlpha = 0.35;
    g.beginPath();
    g.arc(ic.x, ic.y, home.radius * ik, 0, Math.PI * 2);
    g.fill();
    g.globalAlpha = 1;
    mark(home.id, ic.x, ic.y, Math.max(4, home.radius * ik * 0.25), home.color, home.name, where(home));
    for (const m of moons) {
      const p = inPt(m.pos);
      mark(m.id, p.x, p.y, Math.max(3.5, m.radius * ik), m.color, m.name, where(m));
    }
    if (shipFromHome < ireach) this.ship(g, inPt(st.ship), flat(st.heading));

    // the pointer
    g.strokeStyle = 'rgba(234, 242, 250, 0.85)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(this.cx - 8, this.cy);
    g.lineTo(this.cx + 8, this.cy);
    g.moveTo(this.cx, this.cy - 8);
    g.lineTo(this.cx, this.cy + 8);
    g.stroke();

    // --- the list: every body, distance and time, the picked one marked
    this.order = [...st.bodies].sort((a, b) => a.dist - b.dist).map((b) => b.id);
    if (st.platform) this.order.push(PLATFORM_ID);
    let html = '<h2>Systemkarte</h2><table>';
    for (const id of this.order) {
      if (id === PLATFORM_ID) {
        const cls = PLATFORM_ID === this.hover ? 'hov' : '';
        html += `<tr class="${cls}"><td><i style="background:#ffd166"></i>${st.platform!.name}</td><td>Schnellreise</td><td></td><td class="dim">jederzeit</td></tr>`;
        continue;
      }
      const b = st.bodies.find((x) => x.id === id)!;
      const cls = [b.id === st.selected ? 'sel' : '', b.id === this.hover ? 'hov' : ''].join(' ');
      html += `<tr class="${cls}"><td><i style="background:${css(b.color)}"></i>${b.name}</td><td>${where(b)}</td>`
        + `<td>${b.eta === null ? '' : fmtDuration(b.eta)}</td><td class="dim">${b.landable ? 'landbar' : 'noch nicht landbar'}</td></tr>`;
    }
    html += '</table><p class="dim foot">Maus zeigen · Klick oder T: als Ziel wählen · ↑ ↓ durch die Liste · M schließen<br>Landeplattform: mit ↑ ↓ wählen, dann T: man fliegt sofort hin<br>Mit Ziel im All: Shift halten fliegt mit dem Pulsantrieb hin</p>';
    this.list.innerHTML = html;
  }

  private ship(g: CanvasRenderingContext2D, p: { x: number; y: number }, h: { x: number; y: number }) {
    const a = Math.atan2(-h.y, h.x);
    g.save();
    g.translate(p.x, p.y);
    g.rotate(a);
    g.fillStyle = '#8ff0ff';
    g.beginPath();
    g.moveTo(9, 0);
    g.lineTo(-6, 5);
    g.lineTo(-3, 0);
    g.lineTo(-6, -5);
    g.closePath();
    g.fill();
    g.restore();
  }
}
