// The ship breaking up: a flash, a fireball that swells and fades, smoke that rises, and pieces of the hull
// in the ship's colours that fly off, fall and come to rest on the ground. Planet frame, like the ship.
// Lives a few seconds, then removes itself (alive turns false).
import {
  AdditiveBlending, BoxGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, Vector3,
} from 'three';
import type { WalkWorld } from '../player/walker';
import { toon } from '../render/toon';
import { surfaceR } from './flight';

interface Piece {
  mesh: Mesh;
  vel: Vector3;
  spin: Vector3;
  rest: boolean;
}

interface Puff {
  mesh: Mesh;
  mat: MeshBasicMaterial;
  vel: Vector3;
  /** largest radius, m, and when it shows up and how long it lasts, s */
  size: number;
  start: number;
  life: number;
}

/** fire: yellow when young, then orange, red and dark */
const FIRE: [number, number, number][] = [[1, 0.85, 0.4], [1, 0.5, 0.1], [0.8, 0.16, 0.04], [0.22, 0.1, 0.07]];
function fireColour(age: number, out: MeshBasicMaterial['color']) {
  const x = Math.min(2.999, age * 3), i = Math.floor(x), f = x - i;
  const a = FIRE[i], b = FIRE[i + 1];
  out.setRGB(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
}

const LIFE = 6;
const tmp = new Vector3();

export class Explosion {
  readonly root = new Group();
  private t = 0;
  private pieces: Piece[] = [];
  private puffs: Puff[] = [];
  private flames: Puff[] = [];
  private flash: Mesh;
  private flashMat: MeshBasicMaterial;
  private up: Vector3;

  /** at: the middle of the ship, vel: its velocity when it hit */
  constructor(at: Vector3, vel: Vector3, private world: WalkWorld) {
    this.root.position.copy(at);
    this.up = at.clone().normalize();
    const ball = new IcosahedronGeometry(1, 3);
    const rnd = () => new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);

    // a short flash
    this.flashMat = new MeshBasicMaterial({ color: 0xfff4d0, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false });
    this.flash = new Mesh(ball, this.flashMat);
    this.root.add(this.flash);

    // fire: many balls that burst out, swell, cool from yellow to red and go dark
    for (let i = 0; i < 22; i++) {
      const mat = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false });
      const mesh = new Mesh(ball, mat);
      const vel = rnd().normalize().multiplyScalar(4 + Math.random() * 9).addScaledVector(this.up, 3 + Math.random() * 4);
      this.flames.push({ mesh, mat, vel, size: 2.5 + Math.random() * 3.5, start: Math.random() * 0.25, life: 0.9 + Math.random() * 0.9 });
      this.root.add(mesh);
    }

    // smoke: dark puffs that rise slowly and spread
    for (let i = 0; i < 16; i++) {
      const mat = new MeshBasicMaterial({ color: i % 3 ? 0x2f2b29 : 0x4d4642, transparent: true, opacity: 0, depthWrite: false });
      const mesh = new Mesh(ball, mat);
      const vel = rnd().multiplyScalar(5).addScaledVector(this.up, 3 + Math.random() * 6);
      mesh.position.copy(rnd()).multiplyScalar(3);
      this.puffs.push({ mesh, mat, vel, size: 2.5 + Math.random() * 3, start: 0.3 + Math.random() * 0.8, life: LIFE - 1.2 });
      this.root.add(mesh);
    }

    // pieces of the hull in the ray's colours (ship/designs.ts), flung outwards and a little along the way the ship flew
    const mats = [toon({ color: 0xf0ebe0 }), toon({ color: 0x3f9f97 }), toon({ color: 0xe2643c }), toon({ color: 0x353a44 })];
    const keep = vel.clone().multiplyScalar(0.25);
    keep.addScaledVector(this.up, -Math.min(0, keep.dot(this.up)));
    for (let i = 0; i < 36; i++) {
      const s = 0.3 + Math.random() * 1.1;
      const mesh = new Mesh(new BoxGeometry(s, s * (0.2 + Math.random() * 0.5), s * (0.5 + Math.random())), mats[i % mats.length]);
      mesh.castShadow = true;
      const dir = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const v = dir.multiplyScalar(10 + Math.random() * 25).addScaledVector(this.up, 8 + Math.random() * 14).add(keep);
      this.pieces.push({ mesh, vel: v, spin: new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(14), rest: false });
      this.root.add(mesh);
    }
  }

  get alive() {
    return this.t < LIFE;
  }

  update(dt: number) {
    this.t += dt;
    const t = this.t;
    // a white flash in the first moment
    this.flash.scale.setScalar(3 + t * 40);
    this.flashMat.opacity = Math.max(0, 0.8 - t / 0.2);
    this.flash.visible = this.flashMat.opacity > 0;
    for (const p of this.flames) {
      const age = (t - p.start) / p.life;
      p.mesh.visible = age > 0 && age < 1;
      if (!p.mesh.visible) continue;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.exp(-2.5 * dt)).addScaledVector(this.up, 2 * dt);
      p.mesh.scale.setScalar(p.size * (0.3 + 0.7 * Math.sqrt(Math.min(1, age * 4))));
      fireColour(age, p.mat.color);
      p.mat.opacity = age < 0.7 ? 0.95 : 0.95 * (1 - age) / 0.3;
    }

    for (const p of this.puffs) {
      const age = t - p.start;
      p.mesh.visible = age > 0;
      if (age < 0) continue;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.vel.multiplyScalar(Math.exp(-0.5 * dt)).addScaledVector(this.up, 0.8 * dt);
      p.mesh.scale.setScalar(p.size * (0.4 + 0.6 * (1 - Math.exp(-age * 0.9))));
      p.mat.opacity = Math.min(0.75, age * 2) * Math.max(0, 1 - age / p.life);
    }

    const g = this.world.g;
    for (const p of this.pieces) {
      if (p.rest) continue;
      p.vel.addScaledVector(this.up, -g * dt);
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.spin.x * dt;
      p.mesh.rotation.y += p.spin.y * dt;
      p.mesh.rotation.z += p.spin.z * dt;
      // on the ground: a small hop, then it lies still
      tmp.copy(p.mesh.position).add(this.root.position);
      const r = tmp.length(), ground = surfaceR(this.world, tmp.divideScalar(r)) + 0.15;
      if (r < ground) {
        p.mesh.position.addScaledVector(this.up, ground - r);
        if (p.vel.length() < 4) p.rest = true;
        else {
          const into = p.vel.dot(this.up);
          p.vel.addScaledVector(this.up, -into * 1.35).multiplyScalar(0.5);
          p.spin.multiplyScalar(0.5);
        }
      }
    }
  }

  dispose() {
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.root.removeFromParent();
  }
}
