// The ship from basic shapes (OPEN_QUESTIONS, no. 6): the same body and colours as the wreck of phase 0,
// whole. Nose at +Z, gear feet at y = 0 (flight.ts). Two engine pods beside the tail swivel: pointing down
// while hovering and landed, backwards in flight; their glow follows the throttle. The gear folds away
// in flight. Placeholder until the final ship model (phase 3).
import { BoxGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import { toon } from '../render/toon';
import { CENTRE_Y, GEAR, type Ship } from './flight';

export class ShipModel {
  readonly root = new Group();
  private pods: Group[] = [];
  private flames: Mesh[] = [];
  private gear: Group[] = [];
  private tilt = 0;
  private fold = 0;

  constructor() {
    const hull = toon({ color: 0xd9d4c8 });
    const accent = toon({ color: 0xe07a3a });
    const dark = toon({ color: 0x3a3f48 });
    const glass = toon({ color: 0x24344a });
    const glow = new MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.85 });
    const y = CENTRE_Y;

    const body = new Mesh(new CapsuleGeometry(1.5, 7, 6, 16), hull);
    body.rotation.x = Math.PI / 2;
    body.position.y = y;
    this.root.add(body);
    const stripe = new Mesh(new CylinderGeometry(1.53, 1.53, 1.2, 16, 1, true), accent);
    stripe.rotation.x = Math.PI / 2;
    stripe.position.set(0, y, -1.5);
    this.root.add(stripe);
    const canopy = new Mesh(new SphereGeometry(1.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    canopy.position.set(0, y + 1.1, 2.6);
    canopy.scale.set(1, 0.7, 1.6);
    this.root.add(canopy);
    for (const side of [1, -1]) {
      const wing = new Mesh(new BoxGeometry(5.2, 0.25, 2.6), hull);
      wing.position.set(side * 4.0, y - 0.4, -1.2);
      wing.rotation.z = side * -0.06;
      this.root.add(wing);
      const tip = new Mesh(new BoxGeometry(0.3, 0.6, 1.6), accent);
      tip.position.set(side * 6.55, y - 0.1, -1.5);
      this.root.add(tip);
    }
    const fin = new Mesh(new BoxGeometry(0.25, 1.8, 2.0), hull);
    fin.position.set(0, y + 1.6, -4.4);
    fin.rotation.x = -0.35;
    this.root.add(fin);

    // engine pods beside the tail, turning about their own x axis
    for (const side of [1, -1]) {
      const pod = new Group();
      pod.position.set(side * 2.5, y + 0.1, -3.4);
      const shell = new Mesh(new CylinderGeometry(0.7, 0.85, 2.6, 14), side > 0 ? hull : dark);
      shell.rotation.x = Math.PI / 2;
      pod.add(shell);
      const ring = new Mesh(new CylinderGeometry(0.88, 0.88, 0.3, 14, 1, true), accent);
      ring.rotation.x = Math.PI / 2;
      ring.position.z = -1.0;
      pod.add(ring);
      // the flame points out of the back of the pod (−Z)
      const flame = new Mesh(new ConeGeometry(0.6, 2.4, 12, 1, true), glow);
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -2.5;
      pod.add(flame);
      this.pods.push(pod);
      this.flames.push(flame);
      this.root.add(pod);
    }

    // gear: a leg and a foot at each of the four points of flight.ts
    for (const [x, z] of GEAR) {
      const g = new Group();
      g.position.set(x * 0.6, y - 1.2, z);
      const leg = new Mesh(new CylinderGeometry(0.12, 0.12, 1.0, 8), dark);
      leg.position.set(x * 0.4, -0.2, 0);
      leg.rotation.z = Math.sign(x) * -0.6;
      g.add(leg);
      const foot = new Mesh(new CylinderGeometry(0.35, 0.4, 0.15, 10), dark);
      foot.position.set(x * 0.4, -0.62, 0);
      g.add(foot);
      this.gear.push(g);
      this.root.add(g);
    }

    this.root.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = o.material !== glow;
        // convex parts need no shadow on themselves; it only makes dark blotches on the hull
        o.receiveShadow = false;
      }
    });
  }

  /** follow the ship; dt for the swivelling pods and the gear */
  update(s: Ship, dt: number) {
    this.root.position.copy(s.pos);
    this.root.quaternion.copy(s.q);
    const k = 1 - Math.exp(-3 * dt);
    // pods: 0 = nozzles down (hover), 1 = backwards (flight)
    this.tilt += ((s.mode === 'flight' ? 1 : 0) - this.tilt) * k;
    const ang = (1 - this.tilt) * (Math.PI / 2);
    for (const p of this.pods) p.rotation.x = -ang;
    const power = s.mode === 'landed' ? 0 : s.mode === 'hover' ? 0.45 + s.vel.length() * 0.01 : 0.4 + s.throttle * 0.6;
    for (const f of this.flames) {
      f.visible = power > 0.01;
      f.scale.set(0.6 + power * 0.5, 0.4 + power * 1.2, 0.6 + power * 0.5);
    }
    // gear folds up into the hull in flight
    this.fold += ((s.mode === 'flight' ? 1 : 0) - this.fold) * k;
    for (const g of this.gear) {
      g.scale.y = 1 - this.fold * 0.85;
      g.visible = this.fold < 0.97;
    }
  }

  dispose() {
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.root.removeFromParent();
  }
}
