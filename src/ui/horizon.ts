// The artificial horizon (after Oliversum's navball, src/ui/navball.ts): a ball showing the sky (blue) and
// the ground (brown) around the ship as seen along its nose, with lines every 10° of height and every 30°
// of direction, the white horizon, the compass points on it, where the ship is flying (◉, ⊗ for backwards)
// and, while the landing automatic flies, the landing place (⊕). The ship symbol in the middle stays put.
// "Up" is away from the planet, north is towards its pole (+Y). Drawn per pixel into a small 2D canvas,
// so no second WebGL context is needed; about 0.3 ms per frame.
import { Vector3 } from 'three';
import type { Ship } from '../ship/flight';

const N = 112; // pixels across the ball before scaling
const SIZE = 172; // CSS pixels of the instrument
const DEG = 180 / Math.PI;

const sky = [44, 118, 199], ground = [133, 85, 44];

const up = new Vector3(), north = new Vector3(), east = new Vector3();
const nose = new Vector3(), sUp = new Vector3(), right = new Vector3(), v = new Vector3();

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export class Horizon {
  readonly el: HTMLDivElement;
  private ctx: CanvasRenderingContext2D;
  private ball = document.createElement('canvas');
  private bctx: CanvasRenderingContext2D;
  private img: ImageData;
  private buf: Uint32Array;
  private text: HTMLDivElement;
  private scale: number;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'horizon';
    const c = document.createElement('canvas');
    this.scale = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = Math.round(SIZE * this.scale);
    c.style.width = c.style.height = `${SIZE}px`;
    this.el.append(c);
    this.text = document.createElement('div');
    this.text.className = 'readout';
    this.el.append(this.text);
    parent.append(this.el);
    this.ctx = c.getContext('2d')!;
    this.ball.width = this.ball.height = N;
    this.bctx = this.ball.getContext('2d')!;
    this.img = this.bctx.createImageData(N, N);
    this.buf = new Uint32Array(this.img.data.buffer);
  }

  set visible(on: boolean) {
    this.el.classList.toggle('hidden', !on);
  }

  /** spot: the landing place (a unit direction) while the landing automatic flies */
  update(s: Ship, radius: number, spot: Vector3 | null) {
    up.copy(s.pos).normalize();
    north.set(0, 1, 0).addScaledVector(up, -up.y);
    if (north.lengthSq() < 1e-8) north.set(0, 0, 1).addScaledVector(up, -up.z);
    north.normalize();
    east.crossVectors(north, up);
    // the ship's display frame: right, up, forward (the model's +X is its left side)
    nose.set(0, 0, 1).applyQuaternion(s.q);
    sUp.set(0, 1, 0).applyQuaternion(s.q);
    right.set(-1, 0, 0).applyQuaternion(s.q);

    // display frame -> east, up, north
    const m00 = right.dot(east), m01 = sUp.dot(east), m02 = nose.dot(east);
    const m10 = right.dot(up), m11 = sUp.dot(up), m12 = nose.dot(up);
    const m20 = right.dot(north), m21 = sUp.dot(north), m22 = nose.dot(north);
    const buf = this.buf, px1 = (2 / N) * DEG;
    for (let j = 0; j < N; j++) {
      const py = 1 - ((j + 0.5) * 2) / N;
      for (let i = 0; i < N; i++) {
        const px = ((i + 0.5) * 2) / N - 1;
        const r2 = px * px + py * py;
        if (r2 > 1) {
          buf[j * N + i] = 0;
          continue;
        }
        const z = Math.sqrt(1 - r2);
        const hx = m00 * px + m01 * py + m02 * z;
        const hy = m10 * px + m11 * py + m12 * z;
        const hz = m20 * px + m21 * py + m22 * z;
        const lat = Math.asin(Math.max(-1, Math.min(1, hy))) * DEG;
        const base = hy > 0 ? sky : ground;
        const w = px1 / Math.max(0.25, z);
        let white = 0;
        // heights every 10°, directions every 30°, the horizon
        const dLat = Math.abs(((lat / 10 + 0.5) % 1 + 1) % 1 - 0.5) * 10;
        white = Math.max(white, (1 - smoothstep(0, w * 1.3, dLat)) * 0.32);
        if (Math.abs(lat) < 80) {
          const lon = Math.atan2(hx, hz) * DEG;
          const dLon = Math.abs(((lon / 30 + 0.5) % 1 + 1) % 1 - 0.5) * 30 * Math.cos(lat / DEG);
          white = Math.max(white, (1 - smoothstep(0, w * 1.3, dLon)) * 0.22);
        }
        white = Math.max(white, 1 - smoothstep(w * 0.8, w * 2.4, Math.abs(lat)));
        const r = Math.sqrt(r2);
        const shade = (0.55 + 0.45 * z) * (smoothstep(1, 0.94, r) * 0.6 + 0.4);
        const alpha = Math.min(1, (1 - r) * N * 0.5);
        const R = (base[0] + (255 - base[0]) * white) * shade;
        const G = (base[1] + (255 - base[1]) * white) * shade;
        const B = (base[2] + (255 - base[2]) * white) * shade;
        buf[j * N + i] = ((alpha * 255) << 24) | ((B & 255) << 16) | ((G & 255) << 8) | (R & 255);
      }
    }
    this.bctx.putImageData(this.img, 0, 0);

    const ctx = this.ctx, k = this.scale, size = SIZE * k, c = size / 2, rad = size * 0.4;
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.ball, c - rad, c - rad, rad * 2, rad * 2);
    ctx.lineWidth = 1.2 * k;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(c, c, rad + 1 * k, 0, Math.PI * 2);
    ctx.stroke();

    /** a direction (planet frame) on the ball: screen point, or null when it lies behind */
    const onBall = (d: Vector3): [number, number] | null => {
      const z = d.dot(nose);
      if (z < 0) return null;
      return [c + d.dot(right) * rad, c - d.dot(sUp) * rad];
    };
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // compass points on the horizon
    ctx.font = `600 ${11 * k}px system-ui, sans-serif`;
    for (const [label, a] of [['N', 0], ['O', 90], ['S', 180], ['W', 270]] as const) {
      v.copy(north).multiplyScalar(Math.cos(a / DEG)).addScaledVector(east, Math.sin(a / DEG));
      const p = onBall(v);
      if (!p) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillText(label, p[0] + 0.8 * k, p[1] - 8 * k + 0.8 * k);
      ctx.fillStyle = '#fff';
      ctx.fillText(label, p[0], p[1] - 8 * k);
    }

    // the bank scale over the ball and the pointer to the sky
    const bank = Math.atan2(-right.dot(up), sUp.dot(up));
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    for (const a of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) {
      const t = (a / DEG) - Math.PI / 2, l = a % 30 === 0 ? 8 : 5;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(t) * (rad + 4 * k), c + Math.sin(t) * (rad + 4 * k));
      ctx.lineTo(c + Math.cos(t) * (rad + (4 + l) * k), c + Math.sin(t) * (rad + (4 + l) * k));
      ctx.stroke();
    }
    {
      const t = -bank - Math.PI / 2, r0 = rad + 3 * k;
      ctx.fillStyle = '#ffd34d';
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(t) * r0, c + Math.sin(t) * r0);
      ctx.lineTo(c + Math.cos(t + 0.06) * (r0 + 11 * k), c + Math.sin(t + 0.06) * (r0 + 11 * k));
      ctx.lineTo(c + Math.cos(t - 0.06) * (r0 + 11 * k), c + Math.sin(t - 0.06) * (r0 + 11 * k));
      ctx.closePath();
      ctx.fill();
    }

    // where it flies, and where the landing automatic is going
    const speed = s.vel.length();
    ctx.font = `${16 * k}px system-ui, sans-serif`;
    if (speed > 1) {
      v.copy(s.vel).divideScalar(speed);
      const pro = onBall(v);
      if (pro) this.mark(pro, '◉', '#c6ff6b');
      const retro = onBall(v.negate());
      if (retro) this.mark(retro, '⊗', '#c6ff6b');
    }
    if (spot) {
      v.copy(spot).multiplyScalar(radius).sub(s.pos).normalize();
      const p = onBall(v);
      if (p) this.mark(p, '⊕', '#ff9df0');
    }

    // the ship: fixed in the middle
    ctx.strokeStyle = '#ffb020';
    ctx.lineWidth = 2.4 * k;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c - 30 * k, c);
    ctx.lineTo(c - 12 * k, c);
    ctx.lineTo(c - 6 * k, c + 7 * k);
    ctx.lineTo(c, c);
    ctx.lineTo(c + 6 * k, c + 7 * k);
    ctx.lineTo(c + 12 * k, c);
    ctx.lineTo(c + 30 * k, c);
    ctx.stroke();

    const course = ((Math.atan2(nose.dot(east), nose.dot(north)) * DEG) + 360) % 360;
    const pitch = Math.asin(Math.max(-1, Math.min(1, nose.dot(up)))) * DEG;
    const vz = s.vel.dot(up);
    this.text.textContent = `Kurs ${course.toFixed(0).padStart(3, '0')}° · Neigung ${pitch >= 0 ? '+' : ''}${pitch.toFixed(0)}° · ${vz >= 0 ? '↑' : '↓'} ${Math.abs(vz).toFixed(1)} m/s`;
  }

  private mark(p: [number, number], sym: string, color: string) {
    const ctx = this.ctx, k = this.scale;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(sym, p[0] + 1 * k, p[1] + 1 * k);
    ctx.fillStyle = color;
    ctx.fillText(sym, p[0], p[1]);
  }
}
