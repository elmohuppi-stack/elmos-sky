// A small body near the home planet, Pip (GDD: 300 m, a mini moon 15 km from Mira), as a real mesh on its
// circle: one can fly up to it, and the ship bounces off it. A stand-in until Pip gets its own terrain,
// gravity and walking in phase 2; until then the ship's "up" stays Mira's. Lumpy from noise, in toon
// steps, not hidden by the fog, so it shows in the day sky like a moon.
import { IcosahedronGeometry, Mesh, Vector3 } from 'three';
import type { SkyBody } from '../data/types';
import { fbm, ridges, simplex3, smooth } from '../gen/noise';
import type { Collider } from '../player/walker';
import { toon } from '../render/toon';
import { bodyPosition, type OrbitFrame } from '../universe/orbits';

export class Moon {
  readonly mesh: Mesh;
  /** for the ship: Pip as one big sphere, planet frame */
  readonly collider: Collider;
  readonly pos = new Vector3();

  constructor(readonly body: SkyBody, private frame: OrbitFrame, seed: number) {
    // vertices relative to Pip's centre: small numbers, good for float32
    const geo = new IcosahedronGeometry(body.radius, 24);
    const p = geo.getAttribute('position');
    const n1 = simplex3(seed + 1), n2 = simplex3(seed + 2);
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      // gentle lumps, and rims of craters from the crests of a ridged noise
      const lumps = fbm(n1, v.x, v.y, v.z, 4, 2.2, 0.5) * 0.06;
      const crater = smooth(0.55, 0.85, ridges(n2, v.x, v.y, v.z, 2, 3.5)) * 0.025;
      v.multiplyScalar(body.radius * (1 + lumps + crater));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    this.mesh = new Mesh(geo, toon({ color: body.color, fog: false }));
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.collider = { center: this.pos, radius: body.radius * 1.05 };
  }

  /** onto its circle at game time t */
  update(t: number) {
    bodyPosition(this.body, this.frame, t, this.pos);
    this.mesh.position.copy(this.pos);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.removeFromParent();
  }
}
