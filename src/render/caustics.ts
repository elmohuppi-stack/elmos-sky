// Light on the sea floor (Phase 5b, Lichtmuster): the sun through the water plays soft bright patches over the
// bottom. Here: flat discs with a soft spot drawn once on a canvas (no files), additive, lying on the ground.
//
// The patches stay where they are on the ground: the sea floor is cut into square cells in a fixed map (an
// azimuthal projection around one point of the planet), and each cell has one patch at a place fixed by its
// index. Walking does not move them; the diver just sees more cells come and go at the edge of the range, and
// those fade out with distance first, so nothing pops. A patch is computed once per cell, not every frame.
// Planet frame; the instanced mesh sits near the eye and the matrices are relative to it (no coordinates
// measured from the planet's centre are drawn). Shown only under the surface (uw, 0..1).
import { AdditiveBlending, CanvasTexture, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from 'three';
import type { Dir } from '../gen/vec';

export const CAUSTICS = {
  /** the square cells of the map (m); one patch lies in each cell */
  cell: 6,
  /** the cells looked at on each side of the diver's cell: 3 cells = 18 m, more than the range */
  reach: 3,
  /** a patch is full up to range - fade (m) and gone at range (m) */
  range: 16,
  fade: 5,
  /** the size of a patch (m) and how much it pulses */
  size: 3.4,
  pulse: 0.25,
  /** the patch lies this far above the ground (m), so it does not fight with the terrain */
  lift: 0.3,
};

const WINDOW = 2 * CAUSTICS.reach + 1;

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

/** a fixed pseudo-random number in [0, 1) for a cell: the same on every visit */
function hash(ix: number, iy: number, salt: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** the map's centre: the planet's +Y pole; the map lies in the plane of X and Z around it */
const POLE = new Vector3(0, 1, 0);

interface Patch {
  /** the place on the planet, in the planet frame */
  pos: Vector3;
  quat: Quaternion;
  /** the patch's ground is this far under the surface (m); positive means under water */
  depth: number;
  /** its own rhythm of pulsing */
  phase: number;
}

export class Caustics {
  readonly mesh: InstancedMesh;
  private readonly material: MeshBasicMaterial;
  private readonly cells = new Map<number, Patch>();
  private readonly slots: Patch[] = [];
  private readonly m = new Matrix4();
  private readonly s = new Vector3();
  private readonly rel = new Vector3();
  private readonly zAxis = new Vector3(0, 0, 1);

  constructor(private radius: number, private seaLevel: number, private height: (d: Dir) => number) {
    this.material = new MeshBasicMaterial({
      map: spot(),
      color: new Color(0xbff3f2),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), this.material, WINDOW * WINDOW);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.visible = false;
  }

  /** the unit direction of a point on the map, given in metres from the map's centre */
  private dirAt(x: number, y: number): Dir {
    const r = Math.sqrt(x * x + y * y) / this.radius;
    if (r < 1e-9) return { x: 0, y: 1, z: 0 };
    const k = Math.sin(r) / r;
    const cx = Math.cos(r);
    return { x: (x / this.radius) * k, y: cx, z: (y / this.radius) * k };
  }

  /** the map's coordinates (m) of a unit direction */
  private mapOf(u: Vector3): { x: number; y: number } {
    const c = Math.max(-1, Math.min(1, u.dot(POLE)));
    const s = Math.sqrt(1 - c * c);
    if (s < 1e-9) return { x: 0, y: 0 };
    const r = Math.acos(c) * this.radius / s;
    return { x: u.x * r, y: u.z * r };
  }

  /** the patch of a cell: made once, then kept */
  private patch(ix: number, iy: number): Patch {
    const key = (ix + 100000) * 200000 + (iy + 100000);
    let p = this.cells.get(key);
    if (p) return p;
    const px = (ix + hash(ix, iy, 1)) * CAUSTICS.cell;
    const py = (iy + hash(ix, iy, 2)) * CAUSTICS.cell;
    const d = this.dirAt(px, py);
    const h = this.height(d);
    const up = new Vector3(d.x, d.y, d.z);
    p = {
      pos: up.multiplyScalar(this.radius + h + CAUSTICS.lift),
      quat: new Quaternion().setFromUnitVectors(this.zAxis, new Vector3(d.x, d.y, d.z)),
      depth: this.seaLevel - h,
      phase: hash(ix, iy, 3) * Math.PI * 2,
    };
    this.cells.set(key, p);
    return p;
  }

  /**
   * every frame: t in seconds, eye in the planet frame, uw 0..1 how far under the surface the eye is. Over land,
   * or with the eye above the water, no patch is drawn.
   */
  update(t: number, eye: Vector3, uw: number) {
    this.mesh.visible = uw > 0.01;
    if (!this.mesh.visible) return;
    this.material.opacity = 0.5 * uw;
    const map = this.mapOf(eye.clone().normalize());
    const ex = Math.floor(map.x / CAUSTICS.cell), ey = Math.floor(map.y / CAUSTICS.cell);
    this.mesh.position.copy(eye);
    let i = 0;
    for (let dy = -CAUSTICS.reach; dy <= CAUSTICS.reach; dy++) {
      for (let dx = -CAUSTICS.reach; dx <= CAUSTICS.reach; dx++) {
        const p = this.patch(ex + dx, ey + dy);
        this.slots[i] = p;
        // the distance to the eye fades the patch out at the edge of the range
        const dist = p.pos.distanceTo(eye);
        const fade = Math.min(1, Math.max(0, (CAUSTICS.range - dist) / CAUSTICS.fade));
        // a patch is only seen where the ground lies under the water
        const deep = Math.min(1, Math.max(0, (p.depth - 0.3) / 1.2));
        const k = 1 + CAUSTICS.pulse * Math.sin(t * 1.3 + p.phase) + 0.1 * Math.sin(t * 0.7 + p.phase * 2);
        const size = CAUSTICS.size * k * fade * deep;
        this.rel.copy(p.pos).sub(eye);
        this.m.compose(this.rel, p.quat, this.s.set(size, size, size));
        this.mesh.setMatrixAt(i, this.m);
        i++;
      }
    }
    // bound the cache: the cells far away are made again if the diver comes back
    if (this.cells.size > 600) this.cells.clear();
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.map?.dispose();
    this.material.dispose();
    this.mesh.removeFromParent();
  }
}
