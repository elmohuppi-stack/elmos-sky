// The ship, built from basic shapes (OPEN_QUESTIONS, no. 6): since 0.1.21 the ray (draft C in designs.ts,
// chosen in the ship mockup), a flat lifting body with wide wings and a long bubble. All drafts are in
// designs.ts; this class animates what each draft hands back. Nose at +Z, gear feet at y = 0
// (flight.ts); the shapes stay within the hull of flight.ts, so flying and colliding are the same for every
// draft. Two engine pods swivel: pointing down while hovering and landed, backwards in flight; their flames
// flicker with the throttle. The gear folds away in flight, and the ship bounces on its legs when it lands
// or when the pilot jumps in. The face on the nose is sleepy while the ship stands empty, awake with a
// pilot aboard, and blinks now and then.
import { Group, type Mesh, MeshBasicMaterial, Mesh as MeshClass, SphereGeometry, Vector3 } from 'three';
import { SEAT, SHIP_CHOICE, SHIP_DRAFTS, type ShipDesign, sharedMaterials } from './designs';
import type { Ship } from './flight';

export { SEAT };

export interface ShipLook {
  /** the canopy: 0 shut, 1 open */
  canopy: number;
  /** someone sits in the ship: the face is awake */
  pilot: boolean;
  /** the engine is not repaired yet (Phase 5): the right pod hangs aside and smokes */
  broken?: boolean;
}

/** puffs of grey smoke from the broken pod, one after the other */
const PUFFS = 4;

export class ShipModel {
  readonly root = new Group();
  /** everything above the legs: it bounces on them */
  private upper = new Group();
  private pods: Group[];
  private flames: Mesh[];
  private gear: Group[];
  private canopy: Group;
  private canopyLift: number;
  private legHeight: number;
  private antenna: Group | null;
  private bulb: Mesh | null;
  private navLights: Mesh[];
  private eyes: Mesh[];
  /** the smoke of a broken engine: puffs over the right pod (pods[0]), shown only while it is broken */
  private smoke = new Group();
  private puffs: Mesh[] = [];
  /** how far the broken pod hangs aside, 0 when whole (eases) */
  private droop = 0;

  private tilt = 0;
  private fold = 0;
  private time = 0;
  /** the springy legs: how far the body is pressed down (m) and how fast */
  private press = 0;
  private pressVel = 0;
  private swing = { x: 0, z: 0, vx: 0, vz: 0 };
  private lastVel = new Vector3();
  private lastMode: Ship['mode'] | null = null;
  private awake = 0;
  private nextBlink = 2;
  private blink = -1;

  constructor(readonly design: ShipDesign = SHIP_CHOICE) {
    this.root.add(this.upper);
    const draft = SHIP_DRAFTS.find((d) => d.id === design) ?? SHIP_DRAFTS[0];
    const p = draft.build(this.upper, sharedMaterials());
    this.pods = p.pods;
    this.flames = p.flames;
    this.gear = p.gear;
    this.canopy = p.canopy;
    this.canopyLift = p.canopyLift;
    this.legHeight = p.legHeight;
    this.antenna = p.antenna;
    this.bulb = p.bulb;
    this.navLights = p.navLights;
    this.eyes = p.eyes;
    // the smoke: grey puffs rising from above the right pod, in the upper part (it bounces with the body)
    const smokeGeo = new SphereGeometry(0.5, 8, 6);
    const base = this.pods[0].position.clone().add(new Vector3(0, 1.1, 0));
    this.smoke.position.copy(base);
    for (let i = 0; i < PUFFS; i++) {
      const puff = new MeshClass(smokeGeo,new MeshBasicMaterial({ color: 0x9aa0a8, transparent: true, opacity: 0.4, depthWrite: false }));
      puff.castShadow = false;
      this.puffs.push(puff);
      this.smoke.add(puff);
    }
    this.smoke.visible = false;
    this.upper.add(this.smoke);
    this.root.traverse((o) => {
      if (o instanceof MeshClass) {
        // glass, glows and flames cast no shadow
        o.castShadow = !(o.material instanceof MeshBasicMaterial);
        // convex parts need no shadow on themselves; it only makes dark blotches on the hull
        o.receiveShadow = false;
      }
    });
  }

  /** the pilot's seat in the planet frame, moving with the body's bounce and wobble (after update) */
  seat(out: Vector3): Vector3 {
    this.upper.updateMatrix();
    return out.copy(SEAT).applyMatrix4(this.upper.matrix).applyQuaternion(this.root.quaternion).add(this.root.position);
  }

  /** a push down on the legs, m/s (landing, the pilot jumping in) */
  bump(v: number) {
    this.pressVel += v;
  }

  /** follow the ship; dt for the swivelling pods, the gear, the springs and the lights */
  update(s: Ship, dt: number, look: ShipLook = { canopy: 0, pilot: false }) {
    this.root.position.copy(s.pos);
    this.root.quaternion.copy(s.q);
    if (dt <= 0) return;
    this.time += dt;
    const t = this.time;
    const k = 1 - Math.exp(-3 * dt);
    // landing: a bounce on the legs, harder the faster it came down
    if (this.lastMode && this.lastMode !== 'landed' && s.mode === 'landed') this.bump(2.2);
    this.lastMode = s.mode;

    // pods: 0 = nozzles down (hover), 1 = backwards (flight)
    this.tilt += ((s.mode === 'flight' || s.mode === 'space' ? 1 : 0) - this.tilt) * k;
    const ang = (1 - this.tilt) * (Math.PI / 2);
    for (const p of this.pods) p.rotation.x = -ang;
    const power = s.mode === 'landed' || s.mode === 'wrecked' ? 0 : s.mode === 'hover' ? 0.45 + s.vel.length() * 0.01 : 0.4 + s.throttle * 0.6;
    this.flames.forEach((f, i) => {
      f.visible = power > 0.01;
      // a quick flicker, a little different in each pod
      const flick = 1 + Math.sin(t * 37 + i * 2.1) * 0.08 + Math.sin(t * 23 + i) * 0.06;
      f.scale.set(0.6 + power * 0.5, (0.4 + power * 1.2) * flick, 0.6 + power * 0.5);
    });

    // gear folds up into the hull in flight; on the ground the legs give under the body
    this.fold += ((s.mode === 'flight' || s.mode === 'space' ? 1 : 0) - this.fold) * k;
    this.pressVel += (-140 * this.press - 9 * this.pressVel) * dt;
    this.press = Math.max(-0.15, Math.min(0.3, this.press + this.pressVel * dt));
    const landed = s.mode === 'landed';
    // with a pilot aboard the landed ship breathes a little
    const breathe = landed && look.pilot ? Math.sin(t * 2.2) * 0.025 : 0;
    const sink = landed ? this.press + breathe : 0;
    this.upper.position.y = -sink;
    for (const g of this.gear) {
      // (the feet stay on the ground: the legs are LEG m tall from hull to sole)
      g.scale.y = (1 - this.fold * 0.85) * (1 - sink / this.legHeight);
      g.visible = this.fold < 0.97;
    }
    // hovering it wobbles a little, like something floating
    const hover = s.mode === 'hover' ? 1 : 0;
    this.upper.rotation.z = Math.sin(t * 2.1) * 0.035 * hover;
    this.upper.rotation.x = Math.sin(t * 1.6 + 1) * 0.02 * hover;

    // the canopy: the front lifts about the hinge at the back
    this.canopy.rotation.x = -look.canopy * this.canopyLift;

    // the antenna: a spring pushed by the ship's acceleration (in the ship frame)
    const acc = s.vel.clone().sub(this.lastVel).divideScalar(dt);
    this.lastVel.copy(s.vel);
    const inv = s.q.clone().invert();
    acc.applyQuaternion(inv);
    const ax = Math.max(-60, Math.min(60, acc.z)), az = Math.max(-60, Math.min(60, acc.x));
    const sw = this.swing;
    sw.vx += (-70 * sw.x - 5 * sw.vx + ax * 0.08 + this.pressVel * 3) * dt;
    sw.vz += (-70 * sw.z - 5 * sw.vz - az * 0.08) * dt;
    sw.x = Math.max(-0.8, Math.min(0.8, sw.x + sw.vx * dt));
    sw.z = Math.max(-0.8, Math.min(0.8, sw.z + sw.vz * dt));
    if (this.antenna) {
      this.antenna.rotation.x = sw.x;
      this.antenna.rotation.z = -0.15 + sw.z;
    }
    // a broken engine: the right pod hangs aside, and grey puffs rise from it
    const broken = look.broken === true;
    this.droop += ((broken ? 1 : 0) - this.droop) * k;
    this.pods[0].rotation.z = this.droop * 0.35;
    this.smoke.visible = broken || this.droop > 0.02;
    for (let i = 0; i < PUFFS; i++) {
      const age = ((t + i * 0.6) % 2.4) / 2.4;
      const puff = this.puffs[i];
      puff.position.set(Math.sin(i * 2.3 + age * 3) * 0.25 * age, age * 2.4, 0);
      puff.scale.setScalar(0.4 + age * 1.1);
      (puff.material as MeshBasicMaterial).opacity = broken ? 0.45 * (1 - age) : 0;
    }

    // lights: the antenna blinks once every 1.6 s, the wing tips take turns
    if (this.bulb) this.bulb.visible = t % 1.6 < 0.9;
    this.navLights[0].visible = (t + 0.5) % 1.2 < 0.6;
    this.navLights[1].visible = t % 1.2 < 0.6;

    // the face: sleepy while empty, awake with a pilot, blinking now and then
    this.awake += ((look.pilot ? 1 : 0) - this.awake) * Math.min(1, dt * 4);
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blink < 0) {
      this.blink = 0;
      this.nextBlink = Math.random() < 0.25 ? 0.3 : 2 + Math.random() * 3;
    }
    let open = 1;
    if (this.blink >= 0) {
      this.blink += dt;
      open = Math.abs(1 - this.blink / 0.08);
      if (this.blink > 0.16) {
        this.blink = -1;
        open = 1;
      }
    }
    // boost or fast flight: a happy squint
    const squint = (s.mode === 'flight' || s.mode === 'space') && s.vel.length() > 120 ? 0.6 : 1;
    const lid = (0.22 + 0.78 * this.awake) * squint;
    for (const e of this.eyes) e.scale.y = (e.userData.y as number) * Math.max(0.1, open * lid);
  }

  dispose() {
    this.root.traverse((o) => {
      if (o instanceof MeshClass) o.geometry.dispose();
    });
    this.root.removeFromParent();
  }
}
