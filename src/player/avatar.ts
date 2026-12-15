// The explorer, built from basic shapes with a procedural walk: legs and arms swing with the distance
// walked, the body bobs and sways a little, in the air the legs pull up. No skeleton, no animation files
// (GDD, section 9). Faces -Z like the walker's look frame. Suit colours follow the ship, so player and ship
// belong together.
// Cute on purpose (10.12.2026): small round body, big round helmet, mittens and round boots. The face is a
// display on the closed dark visor: two glowing eyes that blink, rosy cheeks. A little antenna with a light
// on top wobbles behind every move. So it stays unlike Benweltall's child with real eyes and a glass helmet.
// Besides walking it can sit (in the ship), crouch (before a jump, after landing) and wave: the boarding
// animation (ship/boarding.ts) poses it with these.
import { CapsuleGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { toon } from '../render/toon';
import type { Walker } from './walker';

/** how the figure stands, sits or jumps this frame */
export interface AvatarPose {
  /** feet, planet frame */
  pos: Vector3;
  /** orientation: the figure looks along its local −Z, its up is local +Y */
  q: Quaternion;
  /** m/s, planet frame (the antenna swings with changes of it) */
  vel: Vector3;
  /** looking up (+) or down, rad */
  pitch: number;
  /** along the ground, m/s: the steps */
  speed: number;
  airborne: boolean;
  /** sitting in the ship: legs forward, hands on the controls */
  sitting?: boolean;
  /** 0..1: swimming in the sea (lying forward, arms paddling, legs kicking) */
  swim?: number;
  /** 0..1: squashed down, before a jump and after a landing */
  crouch?: number;
  /** 0..1: waving with the right hand */
  wave?: number;
  /** planet frame: the right arm reaches out to this point, holding the tool (absent: the arm hangs) */
  reach?: Vector3;
}

/** where the parts sit, metres over the ground */
const HIP = 0.44, CHEST = 0.78, SHOULDER = 0.96, HEAD = 1.44, HELMET_R = 0.36;
/** the right shoulder, and the mitten below it (metres from the shoulder, down the arm) */
const SHOULDER_X = 0.33, MITTEN = 0.4;
/** how far the tool's mouth lies ahead of the mitten, towards the aim: the grip sits in the hand */
const HAND_REACH = 0.2;

export class Avatar {
  readonly root = new Group();
  private body = new Group();
  private head = new Group();
  private eyes: Mesh[] = [];
  private antenna = new Group();
  private legs: Group[] = [];
  private arms: Group[] = [];
  private phase = 0;
  private air = 0;
  /** the antenna's swing (a spring) and how fast it swings, about x and z */
  private swing = { x: 0, z: 0, vx: 0, vz: 0 };
  private lastVel = new Vector3();
  /** seconds to the next blink, and how far into a blink */
  private nextBlink = 2;
  private blink = -1;
  private sit = 0;
  /** how much of the swimming pose is on, 0..1 (eased) */
  private swimAmt = 0;
  /** how much of the reaching pose is on, 0..1 (eased) */
  private reachAmt = 0;
  private time = 0;
  private readonly chain = new Matrix4();
  private readonly local = new Vector3();
  private readonly dir = new Vector3();
  private readonly inv = new Quaternion();
  private readonly angles = { x: 0, z: 0 };

  constructor() {
    const suit = toon({ color: 0xe6e0d2 });
    const accent = toon({ color: 0xe07a3a });
    const dark = toon({ color: 0x353a44 });
    const visor = toon({ color: 0x18222f });
    const glow = new MeshBasicMaterial({ color: 0x8ff0ff });
    const warm = new MeshBasicMaterial({ color: 0xffb36b });
    const blush = new MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.55 });

    this.root.add(this.body);
    // a round little body, a dark belt and an orange badge on the chest
    const torso = new Mesh(new CapsuleGeometry(0.27, 0.18, 6, 14), suit);
    torso.position.y = CHEST;
    torso.scale.set(1.1, 1, 0.95);
    this.body.add(torso);
    const belt = new Mesh(new CylinderGeometry(0.3, 0.3, 0.07, 18), dark);
    belt.position.y = HIP + 0.08;
    this.body.add(belt);
    const badge = new Mesh(new CylinderGeometry(0.055, 0.055, 0.03, 14), accent);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.09, CHEST + 0.1, -0.27);
    this.body.add(badge);
    // a rounded backpack with a light strip
    const pack = new Mesh(new CapsuleGeometry(0.15, 0.16, 4, 12), dark);
    pack.scale.set(1.45, 1, 0.75);
    pack.position.set(0, CHEST + 0.02, 0.28);
    this.body.add(pack);
    const strip = new Mesh(new CapsuleGeometry(0.02, 0.18, 2, 6), glow);
    strip.rotation.z = Math.PI / 2;
    strip.position.set(0, CHEST + 0.1, 0.4);
    this.body.add(strip);

    // the big round helmet on a neck ring
    this.head.position.y = HEAD;
    this.body.add(this.head);
    const neck = new Mesh(new TorusGeometry(0.19, 0.045, 8, 20), accent);
    neck.rotation.x = Math.PI / 2;
    neck.position.y = -0.32;
    this.head.add(neck);
    const helmet = new Mesh(new SphereGeometry(HELMET_R, 24, 18), suit);
    this.head.add(helmet);
    // the visor: a dark rounded face, a little out of the helmet
    const face = new Mesh(new SphereGeometry(0.3, 24, 16), visor);
    face.scale.set(1, 0.82, 0.75);
    face.position.set(0, -0.01, -0.19);
    this.head.add(face);
    // two glowing eyes on it, and rosy cheeks below
    for (const x of [-0.1, 0.1]) {
      const eye = new Mesh(new SphereGeometry(0.055, 12, 10), glow);
      eye.scale.set(0.85, 1.35, 0.4);
      eye.position.set(x, 0.02, -0.412);
      this.eyes.push(eye);
      this.head.add(eye);
      const cheek = new Mesh(new SphereGeometry(0.035, 10, 8), blush);
      cheek.scale.set(1.3, 0.7, 0.3);
      cheek.position.set(x * 1.75, -0.08, -0.352);
      this.head.add(cheek);
    }
    // round "ears" on both sides
    for (const x of [-1, 1]) {
      const ear = new Mesh(new CylinderGeometry(0.08, 0.08, 0.07, 14), accent);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(x * (HELMET_R - 0.005), 0, 0.02);
      this.head.add(ear);
    }
    // the antenna on top: a thin stalk with a warm light, swinging about its foot
    this.antenna.position.set(0.1, HELMET_R - 0.03, 0.04);
    this.antenna.rotation.z = -0.25;
    this.head.add(this.antenna);
    const stalk = new Mesh(new CylinderGeometry(0.012, 0.016, 0.2, 6), dark);
    stalk.position.y = 0.1;
    const bulb = new Mesh(new SphereGeometry(0.045, 12, 10), warm);
    bulb.position.y = 0.22;
    this.antenna.add(stalk, bulb);

    // short legs with round boots
    for (const x of [-0.13, 0.13]) {
      const hip = new Group();
      hip.position.set(x, HIP, 0);
      const leg = new Mesh(new CapsuleGeometry(0.1, 0.14, 4, 10), suit);
      leg.position.y = -0.17;
      const boot = new Mesh(new SphereGeometry(0.13, 14, 10), dark);
      boot.scale.set(1, 0.65, 1.35);
      boot.position.set(0, -0.36, -0.04);
      hip.add(leg, boot);
      this.legs.push(hip);
      this.body.add(hip);
    }
    // short arms with orange shoulders and round mittens
    for (const x of [-0.33, 0.33]) {
      const sh = new Group();
      sh.position.set(x, SHOULDER, 0);
      const pad = new Mesh(new SphereGeometry(0.1, 12, 10), accent);
      const arm = new Mesh(new CapsuleGeometry(0.075, 0.22, 4, 8), suit);
      arm.position.y = -0.2;
      const mitten = new Mesh(new SphereGeometry(0.095, 12, 10), dark);
      mitten.position.y = -0.4;
      sh.add(pad, arm, mitten);
      this.arms.push(sh);
      this.body.add(sh);
    }
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = o.material !== glow && o.material !== blush && o.material !== warm;
    });
  }

  /** places the figure at the walker and animates it; speed along the ground in m/s; reach: the point the tool is held out to */
  update(w: Walker, speed: number, dt: number, reach?: Vector3 | null) {
    const up = w.pos.clone().normalize();
    const back = w.fwd.clone().negate();
    const right = new Vector3().crossVectors(w.fwd, up);
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, back));
    // swimming: in the water, also when walking on the bottom (then the body leans less, so it does not dip into the ground)
    this.pose({ pos: w.pos, q, vel: w.vel, pitch: w.pitch, speed, airborne: !w.onGround, swim: w.wet ? (w.onGround ? 0.6 : 1) : 0, reach: reach ?? undefined }, dt);
  }

  /**
   * the mouth of the tool held in the right hand (planet frame, as the pose last placed the figure): the mitten,
   * a little ahead of it towards to, so that the grip sits in the hand and the tool points at to
   */
  mouth(to: Vector3, out: Vector3): Vector3 {
    this.body.updateMatrix();
    this.arms[1].updateMatrix();
    this.chain.multiplyMatrices(this.body.matrix, this.arms[1].matrix);
    this.local.set(0, -MITTEN, 0).applyMatrix4(this.chain);
    out.copy(this.local).applyQuaternion(this.root.quaternion).add(this.root.position);
    this.dir.subVectors(to, out).normalize();
    return out.addScaledVector(this.dir, HAND_REACH);
  }

  /** places and animates the figure in any pose */
  pose(p: AvatarPose, dt: number) {
    this.root.position.copy(p.pos);
    this.root.quaternion.copy(p.q);
    if (dt <= 0) return;
    this.time += dt;
    const speed = p.speed, crouch = p.crouch ?? 0, wave = p.wave ?? 0;
    const fwd = new Vector3(0, 0, -1).applyQuaternion(p.q), right = new Vector3(1, 0, 0).applyQuaternion(p.q);

    // short legs take short steps: a full step cycle every 1.1 m when walking, a little longer running
    this.phase += (speed / (1.0 + speed * 0.1)) * dt * Math.PI;
    const amount = Math.min(1, speed / 3.5);
    this.air += ((p.airborne ? 1 : 0) - this.air) * Math.min(1, dt * 10);
    this.sit += ((p.sitting ? 1 : 0) - this.sit) * Math.min(1, dt * 9);
    this.swimAmt += ((p.swim ?? 0) - this.swimAmt) * Math.min(1, dt * 6);
    const swimK = this.swimAmt;
    const sit = this.sit, stand = 1 - sit;
    const walk = amount * (1 - this.air) * stand;
    const s = Math.sin(this.phase);
    const t = this.time;
    // sitting: legs straight ahead, hands forward on the controls, wiggling a little
    this.legs[0].rotation.x = (s * 0.8 * walk + this.air * 0.6) * stand + 1.45 * sit;
    this.legs[1].rotation.x = (-s * 0.8 * walk + this.air * 0.25) * stand + 1.45 * sit;
    this.arms[0].rotation.x = (-s * 0.7 * walk - this.air * 0.4) * stand + (0.95 + Math.sin(t * 3.1) * 0.06) * sit;
    this.arms[1].rotation.x = (s * 0.7 * walk - this.air * 0.4) * stand + (0.95 + Math.sin(t * 2.7 + 1) * 0.06) * sit;
    // swimming: legs kick, arms paddle in turn, the body lies forward (the pose blends in and out)
    const kick = Math.sin(t * 5);
    this.legs[0].rotation.x += (0.35 * kick - 0.15 - this.legs[0].rotation.x) * swimK;
    this.legs[1].rotation.x += (-0.35 * kick - 0.15 - this.legs[1].rotation.x) * swimK;
    this.arms[0].rotation.x += (-1.7 + 0.9 * Math.sin(t * 2.6) - this.arms[0].rotation.x) * swimK;
    this.arms[1].rotation.x += (-1.7 - 0.9 * Math.sin(t * 2.6) - this.arms[1].rotation.x) * swimK;
    // arms a little out from the body, up and out in the air
    this.arms[0].rotation.z = -0.18 - this.air * 0.9 * stand;
    this.arms[1].rotation.z = 0.18 + this.air * 0.9 * stand;
    // waving: the right arm up and out, the hand going to and fro
    if (wave > 0) {
      this.arms[1].rotation.z += (2.5 + Math.sin(t * 13) * 0.35 - this.arms[1].rotation.z) * wave;
      this.arms[1].rotation.x *= 1 - wave;
    }
    // holding the tool: the right arm reaches out to the aim, eased in and out
    this.reachAmt += ((p.reach ? 1 : 0) - this.reachAmt) * Math.min(1, dt * 8);
    if (p.reach) {
      this.reachAngles(p.reach, p);
      this.arms[1].rotation.x += (this.angles.x - this.arms[1].rotation.x) * this.reachAmt;
      this.arms[1].rotation.z += (this.angles.z - this.arms[1].rotation.z) * this.reachAmt;
    }
    // a bouncy waddle: up twice per cycle, a sway from side to side, leaning into a run
    this.body.position.y = Math.abs(Math.cos(this.phase)) * 0.07 * walk + Math.sin(t * 1.8) * 0.008 - crouch * 0.12;
    this.body.rotation.z = s * 0.07 * walk;
    this.body.rotation.x = -0.1 * Math.min(1, speed / 7) * stand - 1.2 * swimK;
    // squashed in a crouch, a little stretched when flying up
    const stretch = this.air * stand * 0.06;
    this.body.scale.set(1 + crouch * 0.16 - stretch * 0.5, 1 - crouch * 0.22 + stretch, 1 + crouch * 0.16 - stretch * 0.5);
    // the head follows the look up and down, sways against the body; standing, it tilts now and then
    const idle = 1 - amount;
    this.head.rotation.x = Math.max(-0.5, Math.min(0.5, p.pitch * 0.6));
    this.head.rotation.z = -s * 0.05 * walk + idle * Math.sin(t * 0.7) * Math.max(0, Math.sin(t * 0.23)) * 0.14 + wave * Math.sin(t * 6.5) * 0.12;

    // the antenna: a spring pushed by the body's acceleration and the steps
    const acc = p.vel.clone().sub(this.lastVel).divideScalar(dt);
    this.lastVel.copy(p.vel);
    const ax = Math.max(-40, Math.min(40, acc.dot(fwd))), ay = Math.max(-40, Math.min(40, acc.dot(right)));
    const sw = this.swing, k = 90, damp = 7;
    sw.vx += (-k * sw.x - damp * sw.vx + ax * 0.12 + Math.cos(this.phase * 2) * 6 * walk) * dt;
    sw.vz += (-k * sw.z - damp * sw.vz - ay * 0.12) * dt;
    sw.x = Math.max(-0.7, Math.min(0.7, sw.x + sw.vx * dt));
    sw.z = Math.max(-0.7, Math.min(0.7, sw.z + sw.vz * dt));
    this.antenna.rotation.x = sw.x;
    this.antenna.rotation.z = -0.25 + sw.z;

    // blink every two to five seconds, sometimes twice
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blink < 0) {
      this.blink = 0;
      this.nextBlink = Math.random() < 0.2 ? 0.3 : 2 + Math.random() * 3;
    }
    let open = 1;
    if (this.blink >= 0) {
      this.blink += dt;
      open = Math.abs(1 - this.blink / 0.07);
      if (this.blink > 0.14) {
        this.blink = -1;
        open = 1;
      }
    }
    for (const e of this.eyes) e.scale.y = 1.35 * Math.max(0.12, open);
  }

  /**
   * the right arm's angles (x, z, Euler XYZ: the arm's down axis is turned by z, then x) that point its down axis
   * from the shoulder at aim (planet frame), so the hand and what it holds reach out to it
   */
  private reachAngles(aim: Vector3, p: AvatarPose) {
    // the aim in the figure's frame, seen from the right shoulder
    this.dir.copy(aim).sub(p.pos).applyQuaternion(this.inv.copy(p.q).invert());
    this.dir.x -= SHOULDER_X;
    this.dir.y -= SHOULDER;
    this.dir.normalize();
    // rotating (0,−1,0) by z then x gives (sin z, −cos z·cos x, −cos z·sin x): solve for z, then x
    const z = Math.asin(Math.max(-0.95, Math.min(0.95, this.dir.x)));
    this.angles.z = z;
    this.angles.x = Math.atan2(-this.dir.z, -this.dir.y);
  }
}
