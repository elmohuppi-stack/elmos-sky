// The planet map (M on a planet): the ground around the start site seen from above, north up, east to the right,
// in metres from the start site. Land shows its height in colours and shadows, the sea its depth. Fog lies over
// the ground the player has not seen (Plan 2.1, systems/mapknow.ts); marks show only what is known: the start
// site, the sites and the cave once seen, the deposits once the scan pulse found them, the finds the codex knows,
// and the player with the way it looks. The wheel or + and − zoom in on the player. The map is drawn from the
// ground once per planet and kept; marks are drawn on each frame it is open. Plane frame: up, east, north of the start site (world/place.ts), so the metres of the content
// are the map's own. No DOM beyond the card; the maths is pure (see planetmap.test.ts).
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
  /** identifies the planet: the ground is drawn once per key */
  key: string;
  /** how far the map shows from the start site, m, to each side */
  half: number;
  seaLevel: number;
  /** the ground: metres above the planet's radius at a map point */
  height: (p: Point) => number;
  marks: MapMark[];
  player: PlayerMark;
  /** the fog: cells per side over the whole map (2 × half), and whether a cell (column i, row j from the south-west) is seen */
  fog: { side: number; seen: (i: number, j: number) => boolean };
}

/** cells of the ground per side over the whole map: fine enough for the closest zoom */
const N = 280;
/** how far the map zooms in: the part of the map shown is half / zoom to each side */
export const ZOOMS = [1, 2, 4, 8];

/** the middle of the part shown at a zoom: the player, kept so the part stays inside the map */
export function viewCentre(player: Point, half: number, zoom: number): Point {
  const vh = half / zoom, lim = half - vh;
  // + 0 turns −0 into 0
  const c = (x: number) => Math.max(-lim, Math.min(lim, x)) + 0;
  return { x: c(player.x), y: c(player.y) };
}

/** the step of the distance rings: about a quarter of the half shown, from 25 m up */
export function ringStep(viewHalf: number): number {
  for (const s of [25, 50, 100, 200, 500]) if (s * 4 >= viewHalf) return s;
  return 1000;
}
const LEGEND: Record<MarkKind, string> = { start: 'Startplatz', site: 'Ort', deposit: 'Vorkommen', find: 'Fund', cave: 'Höhle' };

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

export class PlanetMap {
  readonly el: HTMLDivElement;
  private canvas: HTMLCanvasElement;
  private side: HTMLDivElement;
  private ground = new Map<string, HTMLCanvasElement>();
  private fogCanvas = document.createElement('canvas');
  /** the zoom step (ZOOMS) */
  private zoomStep = 0;
  open = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'planetmap';
    this.el.className = 'hidden';
    const card = document.createElement('div');
    card.className = 'planetmap-card';
    this.canvas = document.createElement('canvas');
    this.canvas.width = 800;
    this.canvas.height = 800;
    this.side = document.createElement('div');
    this.side.className = 'planetmap-side';
    card.append(this.canvas, this.side);
    this.el.append(card);
    parent.append(this.el);
    // the wheel zooms while the map is open: up is in; a trackpad's many small steps add up to one
    let acc = 0;
    addEventListener('wheel', (e) => {
      if (!this.open) return;
      acc += e.deltaY;
      if (Math.abs(acc) < 40) return;
      this.zoomBy(-Math.sign(acc));
      acc = 0;
    }, { passive: true });
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
  }

  /** zooms by one step: in (+1) or out (−1) */
  zoomBy(dir: number) {
    this.zoomStep = Math.max(0, Math.min(ZOOMS.length - 1, this.zoomStep + Math.sign(dir)));
  }

  /** the ground drawn once per planet: N×N cells, shaded by the slope */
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
    const ctx = this.canvas.getContext('2d')!;
    const W = this.canvas.width, H = this.canvas.height;
    const zoom = ZOOMS[this.zoomStep];
    const vh = v.half / zoom;
    const c = viewCentre(v.player.at, v.half, zoom);
    const S = W / (2 * vh);
    const sx = (p: Point) => W / 2 + (p.x - c.x) * S;
    const sy = (p: Point) => H / 2 - (p.y - c.y) * S;
    const inView = (p: Point) => Math.abs(p.x - c.x) <= vh && Math.abs(p.y - c.y) <= vh;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    // the part of the ground shown: its square in the ground image (rows run from the north)
    const g = this.groundOf(v), k = N / (2 * v.half);
    ctx.drawImage(g, (c.x - vh + v.half) * k, (v.half - c.y - vh) * k, 2 * vh * k, 2 * vh * k, 0, 0, W, H);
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
    const kf = F / (2 * v.half);
    ctx.drawImage(this.fogCanvas, (c.x - vh + v.half) * kf, (v.half - c.y - vh) * kf, 2 * vh * kf, 2 * vh * kf, 0, 0, W, H);
    // rings round the start site, and the north arrow
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1;
    ctx.font = '13px system-ui, sans-serif';
    const step = ringStep(vh);
    for (let r = step; r <= v.half * 1.5; r += step) {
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
      if (m.kind !== 'deposit' || zoom >= 4) {
        ctx.strokeText(m.name, x + 10, y + 5);
        ctx.fillText(m.name, x + 10, y + 5);
      }
    }
    // the player: a point with the way it looks
    const px = sx(v.player.at), py = sy(v.player.at);
    if (v.player.look) {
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
    // the list beside it: where each mark is from the player
    const rows = v.marks.map((m) => ({ m, d: Math.hypot(m.at.x - v.player.at.x, m.at.y - v.player.at.y) }))
      .sort((a, b) => a.d - b.d);
    const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const dist = (d: number) => (d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1)} km`);
    let html = '<h2>Planetenkarte</h2>';
    html += `<p class="dim">Du: ${Math.round(v.player.at.x)} m östlich, ${Math.round(v.player.at.y)} m nördlich des Startplatzes. Zoom ${zoom}×, Ausschnitt ${Math.round(2 * vh)} m.</p>`;
    if (rows.every((r) => r.m.kind === 'start')) html += '<p class="dim">Noch nichts entdeckt. Der Scan-Puls (F) findet Vorkommen, Tiere und Pflanzen; was du gesehen hast, lichtet den Nebel.</p>';
    html += '<table>';
    for (const { m, d } of rows) {
      const inside = Math.abs(m.at.x) <= v.half && Math.abs(m.at.y) <= v.half;
      html += `<tr><td><span class="dot" style="background:${m.color}"></span></td><td>${esc(m.name)}</td><td class="dim">${LEGEND[m.kind]}</td><td class="num">${inside ? dist(d) : `außerhalb · ${dist(d)}`}</td></tr>`;
    }
    html += '</table>';
    html += '<p class="dim foot">Mausrad oder + / − zoomt · M schließt · O Systemkarte</p>';
    this.side.innerHTML = html;
  }
}
