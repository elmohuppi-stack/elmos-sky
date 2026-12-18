// The planet map (M on a planet): the ground around the start site seen from above, north up, east to the right,
// in metres from the start site. Land shows its height in colours and shadows, the sea its depth. Fog lies over
// the ground the player has not seen (Plan 2.1, systems/mapknow.ts); marks show only what is known: the start
// site, the sites and the cave once seen, the deposits once the scan pulse found them, the finds the codex knows,
// and the player with the way it looks. The view follows the player; a drag moves it, the wheel or + and − zoom
// at the point under the pointer (or at the middle), a double click goes back to the player. Outside the known
// square there is only fog, and a player out of view is marked on the edge. The map is drawn from the ground once
// per planet and kept; marks are drawn on each frame it is open. Plane frame: up, east, north of the start site
// (world/place.ts), so the metres of the content are the map's own. No DOM beyond its page; the maths is pure
// (see planetmap.test.ts).
import { Vector3 } from 'three';

/** the start site's frame: its up and the east and north axes on the sphere */
export interface PlaneFrame {
  up: Vector3;
  east: Vector3;
  north: Vector3;
}

export interface Point {
  /** metres east (x) and north (y) of the start site */
  x: number;
  y: number;
}

/** where a unit direction lies on the map, azimuthal equidistant around the start site (exact along any line from it) */
export function planeOf(f: PlaneFrame, dir: Vector3, radius: number): Point {
  const c = Math.max(-1, Math.min(1, dir.dot(f.up)));
  const s = Math.sqrt(1 - c * c);
  if (s < 1e-9) return { x: 0, y: 0 };
  const k = (Math.acos(c) * radius) / s;
  return { x: k * dir.dot(f.east), y: k * dir.dot(f.north) };
}

/** the unit direction at a map point: the inverse of planeOf */
export function dirOf(f: PlaneFrame, p: Point, radius: number): Vector3 {
  const w = Math.hypot(p.x, p.y);
  if (w < 1e-9) return f.up.clone();
  const r = w / radius;
  const t = new Vector3().addScaledVector(f.east, p.x / w).addScaledVector(f.north, p.y / w);
  return f.up.clone().multiplyScalar(Math.cos(r)).addScaledVector(t, Math.sin(r));
}

export type MarkKind = 'start' | 'site' | 'deposit' | 'find' | 'cave';

export interface MapMark {
  kind: MarkKind;
  name: string;
  at: Point;
  /** the colour of the mark, as CSS */
  color: string;
}

export interface PlayerMark {
  at: Point;
  /** the way it looks, on the map (x east, y north); null when it stands still or looks up */
  look: Point | null;
}

export interface MapView {
  /** identifies the planet: the ground is drawn once per key, and the view starts again */
  key: string;
  /** the planet's radius, m: the map stops zooming out before it folds over the far side */
  radius: number;
  /** how far the known square reaches from the start site, m, to each side */
  half: number;
  seaLevel: number;
  /** the ground: metres above the planet's radius at a map point */
  height: (p: Point) => number;
  marks: MapMark[];
  player: PlayerMark;
  /** the fog: cells per side over the whole known square (2 × half), and whether a cell (column i, row j from the south-west) is seen */
  fog: { side: number; seen: (i: number, j: number) => boolean };
}

/** a part of the map: its middle (metres east and north of the start site) and half its width, m, to each side */
export interface View {
  c: Point;
  half: number;
}

/** cells of the ground per side over the known square: fine enough for the closest zoom */
const N = 280;
/** the half width of the view at the start: the known square */
export const START_HALF = 700;

/** how far the view may zoom: from 40 m to 5 km to each side, and not beyond 90 % of the planet's half circle, where the map folds over */
export function zoomLimits(radius: number): { min: number; max: number } {
  return { min: 40, max: Math.min(5000, Math.PI * radius * 0.9) };
}

/** the view after a zoom by f (above 1 zooms out): the point under u (−1 to 1 across the view, north up) stays under it */
export function zoomView(v: View, f: number, u: Point, lim: { min: number; max: number }): View {
  const half = Math.max(lim.min, Math.min(lim.max, v.half * f));
  return { c: { x: v.c.x + u.x * (v.half - half), y: v.c.y + u.y * (v.half - half) }, half };
}

/** where the line from the view's middle to a point leaves the view (inset from its edge, m), or null when the point is in view */
export function edgeOf(v: View, p: Point, inset: number): Point | null {
  const dx = p.x - v.c.x, dy = p.y - v.c.y, m = v.half - inset;
  if (Math.abs(dx) <= m && Math.abs(dy) <= m) return null;
  const tx = Math.abs(dx) > 1e-9 ? m / Math.abs(dx) : Infinity;
  const ty = Math.abs(dy) > 1e-9 ? m / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return { x: v.c.x + dx * t, y: v.c.y + dy * t };
}

/** the step of the distance rings: about a quarter of the half shown, from 25 m up */
export function ringStep(viewHalf: number): number {
  for (const s of [25, 50, 100, 200, 500]) if (s * 4 >= viewHalf) return s;
  return 1000;
}
const LEGEND: Record<MarkKind, string> = { start: 'Startplatz', site: 'Ort', deposit: 'Vorkommen', find: 'Fund', cave: 'Höhle' };

/** a distance for the marks and the player: metres, or km from 1000 m */
function distText(d: number): string {
  return d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`;
}

/** the colour of a ground point: the sea by depth, the land by height and a light from the north-west */
function colourAt(h: number, seaLevel: number, shade: number): [number, number, number] {
  const dh = h - seaLevel;
  if (dh < 0) {
    const d = Math.min(1, -dh / 60);
    return [Math.round(40 - 25 * d), Math.round(120 - 80 * d), Math.round(170 - 90 * d)];
  }
  const t = Math.min(1, dh / 90);
  const r = 95 + (180 - 95) * t, g = 160 + (150 - 160) * t, b = 90 + (120 - 90) * t;
  const k = Math.max(0.55, Math.min(1.25, shade));
  return [Math.round(r * k), Math.round(g * k), Math.round(b * k)];
}

/** draws the part of an image that covers the known square (half to each side) and lies in the view */
function blit(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, half: number, v: View, W: number) {
  const S = W / (2 * v.half);
  const x0 = Math.max(v.c.x - v.half, -half), x1 = Math.min(v.c.x + v.half, half);
  const y0 = Math.max(v.c.y - v.half, -half), y1 = Math.min(v.c.y + v.half, half);
  if (x1 <= x0 || y1 <= y0) return;
  // image rows run from the north, columns from the west
  const kx = img.width / (2 * half), ky = img.height / (2 * half);
  ctx.drawImage(img, (x0 + half) * kx, (half - y1) * ky, (x1 - x0) * kx, (y1 - y0) * ky,
    (x0 - v.c.x + v.half) * S, (v.c.y + v.half - y1) * S, (x1 - x0) * S, (y1 - y0) * S);
}

export class PlanetMap {
  /** the page: the map and, beside it, the list of the marks */
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private side: HTMLDivElement;
  private ground = new Map<string, HTMLCanvasElement>();
  private fogCanvas = document.createElement('canvas');
  /** half the width of the view: the zoom */
  private half = START_HALF;
  /** the middle the view was moved to (a drag, a zoom at a point); null: the view follows the player */
  private manual: Point | null = null;
  private lim = zoomLimits(5000);
  private key = '';
  /** what the last frame showed: its middle, which a drag and a zoom start from */
  private middle: Point = { x: 0, y: 0 };
  /** a drag in progress: where the pointer went down and the middle then */
  private drag: { x: number; y: number; c: Point } | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'planetmap';
    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 800;
    this.canvas.style.touchAction = 'none';
    this.canvas.style.cursor = 'grab';
    this.side = document.createElement('div');
    this.side.className = 'planetmap-side';
    this.el.append(this.canvas, this.side);
    this.el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.wheel(e);
    }, { passive: false });
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.drag = { x: e.clientX, y: e.clientY, c: this.middle };
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.style.cursor = 'grabbing';
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      // the map moves with the pointer: metres per screen pixel of the shown square
      const r = this.canvas.getBoundingClientRect();
      const mx = (2 * this.half) / r.width, my = (2 * this.half) / r.height;
      this.manual = { x: this.drag.c.x - (e.clientX - this.drag.x) * mx, y: this.drag.c.y + (e.clientY - this.drag.y) * my };
    });
    const end = () => {
      this.drag = null;
      this.canvas.style.cursor = 'grab';
    };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('dblclick', () => {
      this.manual = null;
    });
  }

  /** zooms by one step: in (+1) or out (−1), about the middle of the view */
  zoomBy(dir: number) {
    this.zoom(dir > 0 ? 1 / 1.5 : 1.5, { x: 0, y: 0 });
  }

  /** the wheel: up is in; the point under the pointer stays under it; a trackpad's small steps add up smoothly */
  private wheel(e: WheelEvent) {
    const dy = Math.max(-200, Math.min(200, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY));
    const r = this.canvas.getBoundingClientRect();
    const clamp1 = (x: number) => Math.max(-1, Math.min(1, x));
    const u = {
      x: clamp1(((e.clientX - r.left) / r.width) * 2 - 1),
      y: clamp1(1 - ((e.clientY - r.top) / r.height) * 2),
    };
    this.zoom(Math.exp(0.0018 * dy), u);
  }

  /** a zoom by f about the point u: the view stays where the player is, unless it was moved */
  private zoom(f: number, u: Point) {
    const z = zoomView({ c: this.middle, half: this.half }, f, u, this.lim);
    this.half = z.half;
    if (this.manual || u.x || u.y) this.manual = z.c;
  }

  /** the ground drawn once per planet: N×N cells over the known square, shaded by the slope */
  private groundOf(v: MapView): HTMLCanvasElement {
    const cached = this.ground.get(v.key);
    if (cached) return cached;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d')!;
    const img = x.createImageData(N, N);
    const step = (2 * v.half) / N;
    // one height per cell and a border of one cell: the slope comes from the neighbours
    const M = N + 2;
    const hs = new Float32Array(M * M);
    for (let j = 0; j < M; j++) {
      for (let i = 0; i < M; i++) hs[j * M + i] = v.height({ x: -v.half + (i - 0.5) * step, y: v.half - (j - 0.5) * step });
    }
    const hAt = (i: number, j: number) => hs[(j + 1) * M + (i + 1)];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const h = hAt(i, j);
        // slope towards the north-west light: the lit side of a slope is brighter (rows run southwards)
        const gx = (hAt(i + 1, j) - hAt(i - 1, j)) / (2 * step);
        const gy = (hAt(i, j - 1) - hAt(i, j + 1)) / (2 * step);
        const shade = 1 + (0.6 * (gx - gy)) / Math.sqrt(1 + gx * gx + gy * gy);
        const [r, g, b] = colourAt(h, v.seaLevel, shade);
        const o = (j * N + i) * 4;
        img.data[o] = r;
        img.data[o + 1] = g;
        img.data[o + 2] = b;
        img.data[o + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    this.ground.set(v.key, c);
    return c;
  }

  /** every frame it is open: the ground, the marks and the player, and the list beside it */
  draw(v: MapView) {
    if (v.key !== this.key) {
      this.key = v.key;
      this.half = START_HALF;
      this.manual = null;
    }
    this.lim = zoomLimits(v.radius);
    this.half = Math.max(this.lim.min, Math.min(this.lim.max, this.half));
    const ctx = this.canvas.getContext('2d')!;
    const W = this.canvas.width, H = this.canvas.height;
    const half = this.half;
    const c = this.manual ?? v.player.at;
    const view: View = { c, half };
    const S = W / (2 * half);
    this.middle = c;
    const sx = (p: Point) => W / 2 + (p.x - c.x) * S;
    const sy = (p: Point) => H / 2 - (p.y - c.y) * S;
    const inView = (p: Point) => Math.abs(p.x - c.x) <= half && Math.abs(p.y - c.y) <= half;
    ctx.clearRect(0, 0, W, H);
    // beyond the known square nothing is seen: the fog colour fills the rest
    ctx.fillStyle = 'rgb(12,20,32)';
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    blit(ctx, this.groundOf(v), v.half, view, W);
    // the fog over what the player has not seen, soft at its edges
    const F = v.fog.side;
    if (this.fogCanvas.width !== F) this.fogCanvas.width = this.fogCanvas.height = F;
    const fx = this.fogCanvas.getContext('2d')!;
    const fog = fx.createImageData(F, F);
    for (let j = 0; j < F; j++) {
      for (let i = 0; i < F; i++) {
        // image rows run from the north, the cells' rows from the south
        const o = ((F - 1 - j) * F + i) * 4;
        fog.data[o] = 12;
        fog.data[o + 1] = 20;
        fog.data[o + 2] = 32;
        fog.data[o + 3] = v.fog.seen(i, j) ? 0 : 235;
      }
    }
    fx.putImageData(fog, 0, 0);
    blit(ctx, this.fogCanvas, v.half, view, W);
    // rings round the start site, and the north arrow
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.font = '13px system-ui, sans-serif';
    const step = ringStep(half);
    const far = Math.hypot(c.x, c.y) + half * Math.SQRT2;
    for (let r = step, n = 0; r <= far && n < 200; r += step, n++) {
      ctx.beginPath();
      ctx.arc(sx({ x: 0, y: 0 }), sy({ x: 0, y: 0 }), r * S, 0, Math.PI * 2);
      ctx.stroke();
      if (inView({ x: 0, y: r })) ctx.fillText(`${r} m`, sx({ x: 0, y: 0 }) + 4, sy({ x: 0, y: r }) - 3);
    }
    ctx.fillStyle = '#fff';
    ctx.fillText('N', W - 24, 26);
    ctx.beginPath();
    ctx.moveTo(W - 20, 34);
    ctx.lineTo(W - 20, 60);
    ctx.stroke();
    // the marks, with their names
    ctx.font = '600 14px system-ui, sans-serif';
    for (const m of v.marks) {
      if (!inView(m.at)) continue;
      const x = sx(m.at), y = sy(m.at);
      ctx.fillStyle = m.color;
      ctx.strokeStyle = '#0b1320';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (m.kind === 'start') ctx.rect(x - 7, y - 7, 14, 14);
      else if (m.kind === 'cave') ctx.arc(x, y, 7, 0, Math.PI * 2);
      else ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // deposits lie close together at the start: their names are in the list beside the map, unless zoomed in
      if (m.kind !== 'deposit' || half <= 175) {
        ctx.strokeText(m.name, x + 10, y + 5);
        ctx.fillText(m.name, x + 10, y + 5);
      }
    }
    // the player: a point with the way it looks; out of view, a point on the edge
    const at = v.player.at;
    const inside = inView(at);
    const pos = inside ? at : (edgeOf(view, at, 26 / S) ?? at);
    const px = sx(pos), py = sy(pos);
    if (inside && v.player.look) {
      const d = Math.hypot(v.player.look.x, v.player.look.y) || 1;
      const ux = v.player.look.x / d, uy = v.player.look.y / d;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(px + ux * 24, py - uy * 24);
      ctx.lineTo(px - uy * 9, py - ux * 9);
      ctx.lineTo(px + uy * 9, py + ux * 9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#7fe9ff';
    ctx.strokeStyle = '#0b1320';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!inside) {
      ctx.font = '600 14px system-ui, sans-serif';
      ctx.fillStyle = '#7fe9ff';
      ctx.textAlign = px > W / 2 ? 'right' : 'left';
      const dx = px > W / 2 ? -14 : 14;
      ctx.strokeText('Du', px + dx, py + 5);
      ctx.fillText('Du', px + dx, py + 5);
      ctx.textAlign = 'left';
    }
    // the list beside it: where each mark is from the player
    const rows = v.marks.map((m) => ({ m, d: Math.hypot(m.at.x - at.x, m.at.y - at.y) }))
      .sort((a, b) => a.d - b.d);
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const state = this.manual ? 'verschoben · Doppelklick zentriert auf dich' : 'folgt dir';
    let html = `<p class="dim">Du: ${Math.round(at.x)} m östlich, ${Math.round(at.y)} m nördlich des Startplatzes. Ausschnitt ${Math.round(2 * half)} m, ${state}.</p>`;
    if (rows.every((r) => r.m.kind === 'start')) html += '<p class="dim">Noch nichts entdeckt. Der Scan-Puls (F) findet Vorkommen, Tiere und Pflanzen; was du gesehen hast, lichtet den Nebel.</p>';
    html += '<table>';
    for (const { m, d } of rows) {
      const inside = Math.abs(m.at.x) <= v.half && Math.abs(m.at.y) <= v.half;
      html += `<tr><td><span class="dot" style="background:${m.color}"></span></td><td>${esc(m.name)}</td><td class="dim">${LEGEND[m.kind]}</td><td class="num">${inside ? distText(d) : `außerhalb · ${distText(d)}`}</td></tr>`;
    }
    html += '</table>';
    html += '<p class="dim foot">Ziehen verschiebt · Mausrad oder + / − zoomt · Doppelklick zentriert auf dich · M schließt · O Systemkarte</p>';
    this.side.innerHTML = html;
  }
}
