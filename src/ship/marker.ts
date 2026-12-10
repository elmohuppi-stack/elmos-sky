// The landing marker (10.12.2026): a ring on the ground under the hovering ship, lying in the plane of the
// four feet. Green where the ship can land, red where it cannot (too steep, water, trees); the reason is in
// the HUD. So one sees before pressing G whether the ground fits, and where it gets better.
import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import type { GroundCheck } from './flight';

const OK = 0x7dff9a, NO = 0xff6b5a;
const Z = new Vector3(0, 0, 1);

export class LandingMarker {
  readonly mesh: Mesh;
  private mat = new MeshBasicMaterial({ color: OK, transparent: true, opacity: 0.8, depthWrite: false, side: DoubleSide });

  constructor() {
    // the ring lies in its XY plane; the feet stand 3.7 to 4.1 m from the middle
    this.mesh = new Mesh(new RingGeometry(4.3, 4.9, 48), this.mat);
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
  }

  /** null hides it; t (s) lets it pulse gently */
  show(g: GroundCheck | null, t: number) {
    this.mesh.visible = !!g;
    if (!g) return;
    // a little over the ground, so small bumps do not cut through it
    this.mesh.position.copy(g.centre).addScaledVector(g.normal, 0.3);
    this.mesh.quaternion.setFromUnitVectors(Z, g.normal);
    const k = 1 + Math.sin(t * 4) * 0.04;
    this.mesh.scale.set(k, k, 1);
    this.mat.color.setHex(g.ok ? OK : NO);
    this.mat.opacity = g.ok ? 0.85 : 0.6;
  }
}
