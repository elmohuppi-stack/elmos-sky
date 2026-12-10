// The ship from basic shapes (OPEN_QUESTIONS, no. 6), playful on purpose (10.12.2026): a round retro rocket
// lying on its side, with a red nose and fins, portholes, a glass bubble over the pilot, an antenna with a
// blinking light like the explorer's, wing tip lights and springy legs with ball feet. On the nose sits a
// display face like the explorer's visor: sleepy while the ship stands empty, awake with a pilot aboard.
// Nose at +Z, gear feet at y = 0 (flight.ts); the shapes stay within the hull of flight.ts, so flying and
// colliding are as before. Two engine pods beside the tail swivel: pointing down while hovering and landed,
// backwards in flight; their flames flicker with the throttle. The gear folds away in flight, and the ship
// bounces on its legs when it lands or when the pilot jumps in. Placeholder until the final model (phase 3).
import {
  AdditiveBlending, CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial,
  type Material, type Object3D, Shape, SphereGeometry, SplineCurve, TorusGeometry, Vector2, Vector3,
} from 'three';
import { toon } from '../render/toon';
import { CENTRE_Y, GEAR, type Ship } from './flight';

/** where the pilot's feet go when sitting, ship frame (the figure sits facing the nose) */
export const SEAT = new Vector3(0, CENTRE_Y + 0.3, 2.3);

/** the fuselage from tail to nose: (radius, z); a spline through these is turned round the z axis */
const PROFILE: [number, number][] = [
  [0.95, -4.6], [1.3, -4.1], [1.58, -3.1], [1.74, -1.8], [1.8, 0], [1.74, 1.7], [1.52, 3.1], [1.12, 4.3], [0.8, 5.05], [0.48, 5.45], [0.001, 5.66],
];
/** height of the legs from where they meet the hull down to the soles, m */
const LEG = CENTRE_Y - 1.3;
/** where the red nose begins, z */
const NOSE_Z = 3.9;

export interface ShipLook {
  /** the canopy: 0 shut, 1 open */
  canopy: number;
  /** someone sits in the ship: the face is awake */
  pilot: boolean;
}

export class ShipModel {
  readonly root = new Group();
  /** everything above the legs: it bounces on them */
  private upper = new Group();
  private pods: Group[] = [];
  private flames: Mesh[] = [];
  private gear: Group[] = [];
  private canopy = new Group();
  private antenna = new Group();
  private bulb!: Mesh;
  private navLights: Mesh[] = [];
  private eyes: Mesh[] = [];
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

  constructor() {
    const hull = toon({ color: 0xf0e9da });
    const red = toon({ color: 0xe2553c });
    const teal = toon({ color: 0x46b3a8 });
    const dark = toon({ color: 0x353a44 });
    const window = toon({ color: 0x24344a });
    const glass = new MeshBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.28, depthWrite: false });
    const glow = new MeshBasicMaterial({ color: 0x8ff0ff });
    const flameMat = new MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false });
    const coreMat = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false });
    const warm = new MeshBasicMaterial({ color: 0xffb36b });
    const blush = new MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.6 });
    const lightL = new MeshBasicMaterial({ color: 0xff5a5a }), lightR = new MeshBasicMaterial({ color: 0x6dff8a });
    const unlit: Material[] = [glass, glow, flameMat, coreMat, warm, blush, lightL, lightR];
    const y = CENTRE_Y;
    this.root.add(this.upper);
    const add = (m: Mesh, parent: Object3D = this.upper) => (parent.add(m), m);

    // the round body: a lathe from the profile, the nose a second one in red
    const pts = new SplineCurve(PROFILE.map(([r, z]) => new Vector2(r, z))).getPoints(60);
    const radiusAt = (z: number) => {
      for (let i = 1; i < pts.length; i++) {
        if (pts[i].y >= z) {
          const a = pts[i - 1], b = pts[i];
          return a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y || 1);
        }
      }
      return 0;
    };
    const split = pts.findIndex((p) => p.y >= NOSE_Z);
    const lathe = (p: Vector2[], mat: Material) => {
      const m = add(new Mesh(new LatheGeometry(p, 32), mat));
      m.rotation.x = Math.PI / 2;
      m.position.y = y;
      return m;
    };
    lathe(pts.slice(0, split + 1), hull);
    lathe(pts.slice(split), red);
    // the tail: a dark bell with a soft glow inside
    const bell = add(new Mesh(new CylinderGeometry(0.95, 0.7, 0.5, 24, 1, true), dark));
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, y, -4.75);
    const tailGlow = add(new Mesh(new SphereGeometry(0.66, 20, 10), glow));
    tailGlow.scale.set(1, 1, 0.25);
    tailGlow.position.set(0, y, -4.75);

    // bands round the body: a teal one and a thin red one behind it
    const band = (z0: number, z1: number, mat: Material) => {
      const b = add(new Mesh(new CylinderGeometry(radiusAt(z1) + 0.025, radiusAt(z0) + 0.025, z1 - z0, 32, 1, true), mat));
      b.rotation.x = Math.PI / 2;
      b.position.set(0, y, (z0 + z1) / 2);
    };
    band(-2.9, -2.25, teal);
    band(-3.45, -3.25, red);
    band(NOSE_Z - 0.3, NOSE_Z - 0.18, teal);

    // portholes with teal rims, two on each side
    for (const side of [1, -1]) {
      for (const z of [-1.1, 0.5]) {
        const r = radiusAt(z);
        const rim = add(new Mesh(new TorusGeometry(0.34, 0.08, 8, 20), teal));
        rim.rotation.y = Math.PI / 2;
        rim.position.set(side * (r - 0.02), y + 0.2, z);
        const pane = add(new Mesh(new SphereGeometry(0.33, 16, 10), window));
        pane.scale.set(0.2, 1, 1);
        pane.position.set(side * (r - 0.03), y + 0.2, z);
      }
    }

    // the bubble over the pilot, hinged at its back edge: the front lifts to open it
    const cz = SEAT.z + 0.1, cr = 1.2, stretch = 1.25;
    this.canopy.position.set(0, y + 1.3, cz - cr * stretch);
    this.upper.add(this.canopy);
    const bubble = add(new Mesh(new SphereGeometry(cr, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass), this.canopy);
    bubble.scale.set(1, 0.95, stretch);
    bubble.position.z = cr * stretch;
    bubble.renderOrder = 2;
    const frame = add(new Mesh(new TorusGeometry(cr, 0.06, 6, 28, Math.PI), red), this.canopy);
    frame.rotation.y = Math.PI / 2;
    frame.scale.set(stretch, 0.95, 1);
    frame.position.z = cr * stretch;
    const rim = add(new Mesh(new TorusGeometry(cr, 0.1, 8, 32), red));
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1, stretch, 1);
    rim.position.set(0, y + 1.3, cz);
    // a seat back and a small dashboard inside
    const seatBack = add(new Mesh(new CapsuleGeometry(0.32, 0.4, 4, 10), dark));
    seatBack.scale.set(1.2, 1, 0.5);
    seatBack.position.set(0, y + 1.25, SEAT.z - 0.55);
    const dash = add(new Mesh(new CapsuleGeometry(0.12, 0.7, 4, 8), dark));
    dash.rotation.z = Math.PI / 2;
    dash.position.set(0, y + 1.45, SEAT.z + 1.1);
    for (const x of [-0.25, 0, 0.25]) {
      const lamp = add(new Mesh(new SphereGeometry(0.05, 8, 6), x === 0 ? warm : glow));
      lamp.position.set(x, y + 1.56, SEAT.z + 1.05);
    }

    // the face on the nose: a dark display with two glowing eyes and rosy cheeks, looking ahead and a little up
    const face = new Group();
    face.position.set(0, y + 0.3, 5.5);
    face.rotation.x = -0.4;
    this.upper.add(face);
    const visor = add(new Mesh(new SphereGeometry(1, 24, 14), window), face);
    visor.scale.set(0.56, 0.4, 0.22);
    for (const x of [-0.19, 0.19]) {
      const eye = add(new Mesh(new SphereGeometry(1, 12, 10), glow), face);
      eye.scale.set(0.075, 0.12, 0.05);
      eye.position.set(x, 0.05, 0.2);
      this.eyes.push(eye);
      const cheek = add(new Mesh(new SphereGeometry(1, 10, 8), blush), face);
      cheek.scale.set(0.075, 0.04, 0.04);
      cheek.position.set(x * 1.75, -0.14, 0.16);
    }

    // stubby round wings, tips a little up, with a blinking light on each tip: red left (+X), green right
    for (const side of [1, -1]) {
      const wing = add(new Mesh(new SphereGeometry(1, 24, 12), hull));
      wing.scale.set(2.6, 0.26, 1.25);
      wing.position.set(side * 3.5, y - 0.35, -1.3);
      wing.rotation.z = side * 0.12;
      const stripe = add(new Mesh(new SphereGeometry(1, 20, 10), teal));
      stripe.scale.set(0.45, 0.27, 1.05);
      stripe.position.set(side * 4.6, y - 0.22, -1.3);
      stripe.rotation.z = side * 0.12;
      const cap = add(new Mesh(new SphereGeometry(0.36, 14, 10), red));
      cap.position.set(side * 6.0, y - 0.03, -1.3);
      const light = add(new Mesh(new SphereGeometry(0.15, 10, 8), side > 0 ? lightL : lightR));
      light.position.set(side * 6.32, y - 0.03, -1.2);
      this.navLights.push(light);
    }

    // retro fins at the tail: a big one on top, two small ones below (kept above the ground)
    const fin = new Shape();
    fin.moveTo(0, 0);
    fin.lineTo(2.0, 0);
    fin.quadraticCurveTo(2.7, 0.3, 2.55, 1.7);
    fin.quadraticCurveTo(2.45, 2.15, 1.95, 1.95);
    fin.quadraticCurveTo(0.9, 1.0, 0, 0);
    const finGeo = new ExtrudeGeometry(fin, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 2, curveSegments: 12 });
    finGeo.translate(0, 0, -0.08);
    for (const [deg, size] of [[90, 1], [225, 0.6], [315, 0.6]] as const) {
      const a = (deg * Math.PI) / 180, out = new Vector3(Math.cos(a), Math.sin(a), 0);
      const m = add(new Mesh(finGeo, red));
      m.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), out, new Vector3(out.y, -out.x, 0)));
      m.scale.setScalar(size);
      m.position.set(0, y, -2.5).addScaledVector(out, size === 1 ? 1.35 : 0.95);
    }
    // a dot on the top fin
    const dot = add(new Mesh(new CylinderGeometry(0.28, 0.28, 0.36, 16), hull));
    dot.rotation.z = Math.PI / 2;
    dot.position.set(0, y + 2.55, -4.15);

    // the antenna behind the bubble: a thin stalk with a warm light, swinging about its foot
    this.antenna.position.set(0.35, y + 1.72, -0.6);
    this.upper.add(this.antenna);
    const stalk = add(new Mesh(new CylinderGeometry(0.035, 0.05, 0.9, 6), dark), this.antenna);
    stalk.position.y = 0.45;
    this.bulb = add(new Mesh(new SphereGeometry(0.15, 12, 10), warm), this.antenna);
    this.bulb.position.y = 0.95;

    // engine pods beside the tail, turning about their own x axis
    for (const side of [1, -1]) {
      const pod = new Group();
      pod.position.set(side * 2.5, y + 0.1, -3.4);
      const shell = add(new Mesh(new CapsuleGeometry(0.72, 1.3, 6, 16), hull), pod);
      shell.rotation.x = Math.PI / 2;
      const nose = add(new Mesh(new SphereGeometry(0.74, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red), pod);
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 0.65;
      const ring = add(new Mesh(new TorusGeometry(0.74, 0.1, 8, 20), teal), pod);
      ring.position.z = -0.2;
      const nozzle = add(new Mesh(new CylinderGeometry(0.5, 0.68, 0.5, 16, 1, true), dark), pod);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = -1.3;
      // the flame points out of the back of the pod (−Z): a soft outer one and a bright core
      const flame = add(new Mesh(new ConeGeometry(0.55, 2.4, 14, 1, true), flameMat), pod);
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -2.6;
      const core = add(new Mesh(new ConeGeometry(0.28, 1.3, 10, 1, true), coreMat), flame);
      core.position.y = -0.55;
      this.pods.push(pod);
      this.flames.push(flame);
      this.upper.add(pod);
    }

    // springy legs: a strut from the hull to a ball foot at each of the four points of flight.ts, a teal
    // spring round it; the group's origin is where the leg meets the hull, so it folds and squeezes there
    for (const [x, z] of GEAR) {
      const g = new Group();
      const top = new Vector3(x * 0.55, y - 1.3, z), foot = new Vector3(x, 0.17, z);
      g.position.copy(top);
      const along = foot.clone().sub(top);
      const len = along.length();
      const strut = add(new Mesh(new CylinderGeometry(0.1, 0.1, len, 8), dark), g);
      strut.position.copy(along).multiplyScalar(0.5);
      strut.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize());
      for (let i = 0; i < 3; i++) {
        const coil = add(new Mesh(new TorusGeometry(0.17, 0.045, 6, 14), teal), g);
        coil.position.copy(along).multiplyScalar(0.3 + i * 0.16);
        coil.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), along.clone().normalize());
      }
      const ball = add(new Mesh(new SphereGeometry(0.3, 14, 10), red), g);
      ball.scale.set(1.2, 0.6, 1.2);
      ball.position.copy(along);
      this.gear.push(g);
      this.upper.add(g);
    }

    this.root.traverse((o) => {
      if (o instanceof Mesh) {
        o.castShadow = !unlit.includes(o.material as Material);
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
      g.scale.y = (1 - this.fold * 0.85) * (1 - sink / LEG);
      g.visible = this.fold < 0.97;
    }
    // hovering it wobbles a little, like something floating
    const hover = s.mode === 'hover' ? 1 : 0;
    this.upper.rotation.z = Math.sin(t * 2.1) * 0.035 * hover;
    this.upper.rotation.x = Math.sin(t * 1.6 + 1) * 0.02 * hover;

    // the canopy: the front lifts about the hinge at the back
    this.canopy.rotation.x = -look.canopy * 1.05;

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
    this.antenna.rotation.x = sw.x;
    this.antenna.rotation.z = -0.15 + sw.z;
    // lights: the antenna blinks once every 1.6 s, the wing tips take turns
    this.bulb.visible = t % 1.6 < 0.9;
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
    for (const e of this.eyes) e.scale.y = 0.12 * Math.max(0.1, open * lid);
  }

  dispose() {
    this.root.traverse((o) => {
      if (o instanceof Mesh) o.geometry.dispose();
    });
    this.root.removeFromParent();
  }
}
