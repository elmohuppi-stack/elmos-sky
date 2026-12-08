// The explorer, built from basic shapes with a procedural walk: legs and arms swing with the distance
// walked, the body bobs, in the air the legs pull up. No skeleton, no animation files (GDD, section 9).
// Faces -Z like the walker's look frame. Suit colours follow the wreck, so player and ship belong together;
// on purpose unlike Benweltall's round children's-book astronaut.
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { toon } from '../render/toon';
import type { Walker } from './walker';

export class Avatar {
  readonly root = new Group();
  private body = new Group();
  private head = new Group();
  private legs: Group[] = [];
  private arms: Group[] = [];
  private phase = 0;
  private air = 0;

  constructor() {
    const suit = toon({ color: 0xd8d3c6 });
    const accent = toon({ color: 0xe07a3a });
    const dark = toon({ color: 0x353a44 });
    const visor = toon({ color: 0x1b2633 });
    const glow = new MeshBasicMaterial({ color: 0x8ff0ff });

    this.root.add(this.body);
    // torso and belt
    const torso = new Mesh(new CapsuleGeometry(0.24, 0.42, 4, 10), suit);
    torso.position.y = 1.2;
    torso.scale.set(1.15, 1, 0.85);
    this.body.add(torso);
    const belt = new Mesh(new CylinderGeometry(0.27, 0.27, 0.09, 12), dark);
    belt.position.y = 0.96;
    this.body.add(belt);
    const chest = new Mesh(new BoxGeometry(0.22, 0.12, 0.05), accent);
    chest.position.set(0, 1.32, -0.22);
    this.body.add(chest);
    // backpack with a light strip
    const pack = new Mesh(new BoxGeometry(0.42, 0.5, 0.2), dark);
    pack.position.set(0, 1.22, 0.27);
    this.body.add(pack);
    const strip = new Mesh(new BoxGeometry(0.3, 0.04, 0.02), glow);
    strip.position.set(0, 1.36, 0.38);
    this.body.add(strip);
    // helmet with a dark visor and a light on the side
    this.head.position.y = 1.58;
    this.body.add(this.head);
    const helmet = new Mesh(new SphereGeometry(0.2, 14, 10), suit);
    helmet.scale.set(1, 1.05, 1);
    this.head.add(helmet);
    const vis = new Mesh(new SphereGeometry(0.19, 16, 8, Math.PI * 0.1, Math.PI * 0.8, Math.PI * 0.2, Math.PI * 0.42), visor);
    vis.rotation.y = Math.PI;
    vis.position.z = -0.025;
    this.head.add(vis);
    const lamp = new Mesh(new CylinderGeometry(0.035, 0.035, 0.07, 8), glow);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(0.19, 0.04, -0.06);
    this.head.add(lamp);
    const ring = new Mesh(new CylinderGeometry(0.19, 0.21, 0.06, 14), accent);
    ring.position.y = -0.17;
    this.head.add(ring);
    // legs: hip pivot, leg, boot
    for (const x of [-0.12, 0.12]) {
      const hip = new Group();
      hip.position.set(x, 0.92, 0);
      const leg = new Mesh(new CapsuleGeometry(0.09, 0.62, 4, 8), suit);
      leg.position.y = -0.4;
      const boot = new Mesh(new BoxGeometry(0.16, 0.13, 0.3), dark);
      boot.position.set(0, -0.86, -0.05);
      hip.add(leg, boot);
      this.legs.push(hip);
      this.body.add(hip);
    }
    // arms: shoulder pivot, arm, glove
    for (const x of [-0.33, 0.33]) {
      const sh = new Group();
      sh.position.set(x, 1.42, 0);
      const pad = new Mesh(new SphereGeometry(0.1, 10, 8), accent);
      const arm = new Mesh(new CapsuleGeometry(0.075, 0.46, 4, 8), suit);
      arm.position.y = -0.3;
      const glove = new Mesh(new SphereGeometry(0.08, 8, 6), dark);
      glove.position.y = -0.62;
      sh.add(pad, arm, glove);
      this.arms.push(sh);
      this.body.add(sh);
    }
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = true;
    });
  }

  /** places the figure at the walker and animates it; speed along the ground in m/s */
  update(w: Walker, speed: number, dt: number) {
    const up = w.pos.clone().normalize();
    const back = w.fwd.clone().negate();
    const right = new Vector3().crossVectors(w.fwd, up);
    this.root.position.copy(w.pos);
    this.root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, up, back));

    // stride of about 1.6 m per full step cycle when walking, longer when running
    this.phase += (speed / (1.4 + speed * 0.12)) * dt * Math.PI;
    const amount = Math.min(1, speed / 3.5);
    this.air += ((w.onGround ? 0 : 1) - this.air) * Math.min(1, dt * 10);
    const s = Math.sin(this.phase);
    this.legs[0].rotation.x = s * 0.7 * amount * (1 - this.air) + this.air * 0.5;
    this.legs[1].rotation.x = -s * 0.7 * amount * (1 - this.air) + this.air * 0.2;
    this.arms[0].rotation.x = -s * 0.6 * amount * (1 - this.air) + this.air * 0.3;
    this.arms[1].rotation.x = s * 0.6 * amount * (1 - this.air) + this.air * 0.3;
    this.arms[0].rotation.z = -0.08 - this.air * 0.4;
    this.arms[1].rotation.z = 0.08 + this.air * 0.4;
    // bob twice per cycle, lean into the run, breathe when standing
    const t = performance.now() / 1000;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.05 * amount + Math.sin(t * 1.8) * 0.006;
    this.body.rotation.x = -0.12 * Math.min(1, speed / 7);
    // the head follows the look up and down a little
    this.head.rotation.x = Math.max(-0.5, Math.min(0.5, w.pitch * 0.6));
  }
}
