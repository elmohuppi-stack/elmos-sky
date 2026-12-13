// Miras Meer (Phase 5b): a school of small fish in the sea, one instanced mesh. The school swims in a small circle
// over an anchor in the sea; each fish loops on its own inside it, and fish near a diver turn away. The anchor is
// found once from the height function (findSchoolSpot), so it is the same on every visit. Planet frame, no DOM.
import { BufferGeometry, Color, ConeGeometry, InstancedMesh, Matrix4, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Dir } from '../gen/vec';
import { toon } from '../render/toon';

export const FISH = {
  count: 40,
  /** the school's circle over the anchor, m */
  circle: 3,
  /** the circle's speed, rad/s (about two minutes a lap) */
  lap: 0.05,
  /** a diver closer than this scatters the fish, m */
  scare: 4,
  /** how far a scared fish moves away from the diver, m */
  flee: 2.5,
};

/** the sea floor between these depths (m under the surface) is where the school swims */
const FLOOR_MIN = 5, FLOOR_MAX = 9;

const SILVER = new Color(0xb4dde4), ORANGE = new Color(0xf08a3c);

/** a spot in the sea, 40 to 600 m from `from`, where the sea floor lies 5 to 9 m under the surface (or null) */
export function findSchoolSpot(height: (d: Dir) => number, seaLevel: number, radius: number, from: Dir): Vector3 | null {
  const up = new Vector3(from.x, from.y, from.z).normalize();
  const e1 = new Vector3(0, 1, 0).cross(up).normalize();
  const e2 = new Vector3().crossVectors(up, e1);
  const p = new Vector3();
  for (let r = 40; r <= 600; r += 20) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      p.copy(up).addScaledVector(e1, (Math.cos(a) * r) / radius).addScaledVector(e2, (Math.sin(a) * r) / radius).normalize();
      const depth = seaLevel - height(p);
      if (depth >= FLOOR_MIN && depth <= FLOOR_MAX) return p.clone();
    }
  }
  return null;
}

export class FishSchool {
  readonly mesh: InstancedMesh;
  /** the school's centre: unit direction, and its altitude over the planet's radius, m */
  private readonly up: Vector3;
  private readonly alt: number;
  private readonly e1: Vector3;
  private readonly e2: Vector3;
  private readonly phase: Float32Array;
  private readonly rad: Float32Array;
  private readonly speed: Float32Array;
  private readonly lift: Float32Array;
  private readonly scared: Float32Array;
  private readonly m = new Matrix4();
  private readonly p = new Vector3();
  private readonly f = new Vector3();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();
  private readonly tmp = new Vector3();
  private readonly centre = new Vector3();

  /** anchor: a unit direction in the sea; floor: the sea floor there, m over the planet's radius */
  constructor(anchor: Vector3, private readonly radius: number, floor: number, seaLevel: number) {
    this.up = anchor.clone().normalize();
    // the school swims halfway between the floor and the surface
    this.alt = (floor + seaLevel) / 2;
    this.e1 = new Vector3(0, 1, 0).cross(this.up).normalize();
    this.e2 = new Vector3().crossVectors(this.up, this.e1);
    const n = FISH.count;
    this.phase = new Float32Array(n).map((_, i) => ((i * 2.399) % 1) * Math.PI * 2);
    this.rad = new Float32Array(n).map((_, i) => 1.5 + 2 * (((i * 7) % 5) / 4));
    this.speed = new Float32Array(n).map((_, i) => 0.5 + 0.12 * ((i * 3) % 5));
    this.lift = new Float32Array(n).map((_, i) => 0.3 + 0.1 * ((i * 5) % 4));
    this.scared = new Float32Array(n);

    const body = new SphereGeometry(1, 10, 8);
    body.scale(0.25, 0.12, 0.1);
    const tail = new ConeGeometry(0.12, 0.25, 6);
    tail.rotateZ(Math.PI / 2);
    tail.translate(-0.36, 0, 0);
    const geo: BufferGeometry = mergeGeometries([body, tail]) ?? body;
    this.mesh = new InstancedMesh(geo, toon({}), n);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, i % 3 === 0 ? ORANGE : SILVER);
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** every frame: t in seconds, dt in seconds, diver in the planet frame (or null) */
  update(t: number, dt: number, diver: Vector3 | null) {
    const R = this.radius + this.alt;
    const cx = Math.cos(t * FISH.lap) * FISH.circle, cy = Math.sin(t * FISH.lap) * FISH.circle;
    this.centre.copy(this.up).multiplyScalar(R).addScaledVector(this.e1, cx).addScaledVector(this.e2, cy);
    for (let i = 0; i < FISH.count; i++) {
      const a = this.phase[i] + this.speed[i] * t;
      const r = this.rad[i];
      // a loop in the tangent plane, flattened, with a small rise and fall
      const ox = r * Math.cos(a), oy = r * 0.6 * Math.sin(a), oz = this.lift[i] * Math.sin(2 * a + i);
      this.p.copy(this.centre).addScaledVector(this.e1, ox).addScaledVector(this.e2, oy).addScaledVector(this.up, oz);
      // the nose follows the loop
      this.f.copy(this.e1).multiplyScalar(-r * this.speed[i] * Math.sin(a)).addScaledVector(this.e2, 0.6 * r * this.speed[i] * Math.cos(a));
      if (this.f.lengthSq() < 1e-8) this.f.copy(this.e1);
      this.f.normalize();

      if (diver) {
        this.tmp.subVectors(this.p, diver);
        const dist = this.tmp.length();
        const want = dist < FISH.scare ? 1 : 0;
        this.scared[i] += (want - this.scared[i]) * Math.min(1, dt * 4);
        if (this.scared[i] > 0.01) {
          this.p.addScaledVector(this.tmp.normalize(), this.scared[i] * FISH.flee * dt * 2);
          this.f.addScaledVector(this.tmp, this.scared[i] * 0.5).normalize();
        }
      }

      // the fish's frame: nose along f, back along the up direction of the sea, side across
      this.x.copy(this.f);
      this.y.copy(this.up).addScaledVector(this.x, -this.up.dot(this.x)).normalize();
      this.z.crossVectors(this.x, this.y);
      this.m.makeBasis(this.x, this.y, this.z).setPosition(this.p);
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
