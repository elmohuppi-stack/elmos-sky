// Light on the sea floor (Phase 5b, Lichtmuster): the sun through the water plays soft bright patches over the
// bottom. Here: a few dozen flat discs with a soft spot drawn once on a canvas (no files), additive, lying on the
// ground round the diver. They drift and pulse, and they show only under the surface (underWater, 0..1), with
// their heights taken from the ground so they stay on it. The discs are rebuilt a few times a second, not every
// frame. Planet frame, anchored near the eye (like the fish, world/fish.ts); no DOM beyond the one canvas.
import { AdditiveBlending, CanvasTexture, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import type { Dir } from '../gen/vec';

export const CAUSTICS = {
  count: 28,
  /** the patches lie within this distance of the anchor (m) */
  range: 16,
  /** the size of a patch (m) and how much it pulses */
  size: 3.4,
  pulse: 0.25,
  /** how often the patches find their ground again (s) */
  refresh: 0.25,
};

/** a soft round spot, drawn once: bright at the middle, fading out to the edge */
function spot(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** a seeded generator, so the patches lie the same way on every visit */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);

export class Caustics {
  readonly mesh: InstancedMesh;
  private readonly material: MeshBasicMaterial;
  /** per patch: its place round the anchor, its tilt on the ground, whether it lies on the sea floor, its phase */
  private readonly base: { x: number; y: number; phase: number }[] = [];
  private readonly pos: Vector3[] = [];
  private readonly quat: Quaternion[] = [];
  private readonly shown: boolean[] = [];
  private readonly m = new Matrix4();
  private readonly s = new Vector3();
  private readonly up = new Vector3();
  private readonly e1 = new Vector3();
  private readonly e2 = new Vector3();
  private nextRefresh = 0;

  constructor(private radius: number, private seaLevel: number, private height: (d: Dir) => number) {
    const rnd = seeded(4242);
    for (let i = 0; i < CAUSTICS.count; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * CAUSTICS.range;
      this.base.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, phase: rnd() * Math.PI * 2 });
      this.pos.push(new Vector3());
      this.quat.push(new Quaternion());
      this.shown.push(false);
    }
    this.material = new MeshBasicMaterial({
      map: spot(),
      color: new Color(0xbff3f2),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    // the plane lies flat on the ground: its normal (+Z) becomes the up direction of each patch
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), this.material, CAUSTICS.count);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.visible = false;
  }

  /**
   * every frame: t in seconds, eye in the planet frame, uw 0..1 how far under the surface the eye is. The patches
   * stay on the sea floor round the eye; over land, or with the eye above the water, none is drawn.
   */
  update(t: number, eye: Vector3, uw: number) {
    this.mesh.visible = uw > 0.01;
    if (!this.mesh.visible) return;
    this.material.opacity = 0.5 * uw;
    if (t >= this.nextRefresh) {
      this.nextRefresh = t + CAUSTICS.refresh;
      this.place(eye);
    }
    // the pulse: each patch grows and shrinks on its own rhythm, as the light moves on the floor
    for (let i = 0; i < this.base.length; i++) {
      const b = this.base[i];
      const k = 1 + CAUSTICS.pulse * Math.sin(t * 1.3 + b.phase) + 0.1 * Math.sin(t * 0.7 + b.phase * 2);
      const size = this.shown[i] ? CAUSTICS.size * k : 0;
      this.m.compose(this.pos[i], this.quat[i], this.s.set(size, size, size));
      this.mesh.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** the patches on the ground round the eye: their places and tilt, relative to the anchor */
  private place(eye: Vector3) {
    this.up.copy(eye).normalize();
    const anchor = this.up.clone().multiplyScalar(this.radius + this.height(this.up));
    this.mesh.position.copy(anchor);
    // a frame on the sphere at the eye: east and north of the anchor (the reference axis is kept clear of the up)
    const ref = Math.abs(this.up.y) < 0.9 ? Y : X;
    this.e2.crossVectors(this.up, ref).normalize();
    this.e1.crossVectors(this.e2, this.up).normalize();
    const d = new Vector3();
    for (let i = 0; i < this.base.length; i++) {
      const b = this.base[i];
      d.copy(this.up).addScaledVector(this.e1, b.x / this.radius).addScaledVector(this.e2, b.y / this.radius).normalize();
      const h = this.height(d);
      // on land or above the water no patch shows
      this.shown[i] = this.seaLevel - h > 0.5;
      this.pos[i].copy(d).multiplyScalar(this.radius + h + 0.06).sub(anchor);
      this.quat[i].setFromUnitVectors(new Vector3(0, 0, 1), d);
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    this.mesh.removeFromParent();
  }
}
