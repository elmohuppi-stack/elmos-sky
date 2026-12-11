// The ship's drafts for the final model (ROADMAP phase 3), side by side in the ship mockup (schiff.html):
//   heute: the round retro rocket of 0.1.8 to 0.1.20, the placeholder
//   A "Hummel":    short and chubby, a big glass dome, two ducted fans on stubby pylons, two antennae
//   B "Feldwagen": an expedition truck that flies: a rounded box with a raised glass cab, a roof rack with
//                  crates and a dish, nacelles under straight wings, telescopic legs, headlights for eyes
//   C "Rochen":    a flat lifting body with wide blended wings like a ray, a long bubble, slim nacelles in
//                  the trailing edge and small winglets. Chosen on 11.12.2026, in the game since 0.1.21
// Every draft keeps what flying, colliding and boarding rely on (flight.ts, boarding.ts): the nose at +Z, the
// four feet at GEAR on y = 0, the seat at SEAT, the cockpit camera under the glass, everything within the
// hull of flight.ts. ShipModel (model.ts) animates the parts each draft hands back: the canopy on its hinge,
// the swivelling pods with their flames, the legs, the antenna, the blinking lights and the eyes.
import {
  AdditiveBlending, BoxGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh,
  MeshBasicMaterial, type Material, type Object3D, Shape, SphereGeometry, SplineCurve, TorusGeometry, Vector2, Vector3,
} from 'three';
import { toon } from '../render/toon';
import { CENTRE_Y, GEAR } from './flight';

export type ShipDesign = 'heute' | 'A' | 'B' | 'C';

/** the draft in the game: the ray, chosen in the ship mockup (11.12.2026) */
export const SHIP_CHOICE: ShipDesign = 'C';

/** where the pilot's feet go when sitting, ship frame (the figure sits facing the nose) */
export const SEAT = new Vector3(0, CENTRE_Y + 0.3, 2.3);

/** what ShipModel moves */
export interface ShipParts {
  /** hinged at its back edge: rotation.x = −open × canopyLift lifts the front */
  canopy: Group;
  canopyLift: number;
  /** turning about their x axis: nozzles (−Z) backwards in flight, down when hovering */
  pods: Group[];
  /** scaled with the thrust: x and z the width, y the length */
  flames: Mesh[];
  /** origin where the leg meets the hull; squeezed and folded along y */
  gear: Group[];
  /** height of the legs from the hull down to the soles, m */
  legHeight: number;
  /** a spring pushed by the ship's acceleration, swinging about its foot */
  antenna: Group | null;
  /** blinks once every 1.6 s */
  bulb: Mesh | null;
  /** take turns blinking: left (+X) red, right green */
  navLights: Mesh[];
  /** scale.y blinks and narrows when sleepy; userData.y is the open height */
  eyes: Mesh[];
}

/** materials every draft uses: unlit glass, glows and flames, and the lights */
export function sharedMaterials() {
  return {
    glass: new MeshBasicMaterial({ color: 0xa8ecff, transparent: true, opacity: 0.28, depthWrite: false }),
    glow: new MeshBasicMaterial({ color: 0x8ff0ff }),
    flame: new MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.8, blending: AdditiveBlending, depthWrite: false }),
    core: new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: AdditiveBlending, depthWrite: false }),
    warm: new MeshBasicMaterial({ color: 0xffb36b }),
    blush: new MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.6 }),
    lightL: new MeshBasicMaterial({ color: 0xff5a5a }),
    lightR: new MeshBasicMaterial({ color: 0x6dff8a }),
  };
}

type Shared = ReturnType<typeof sharedMaterials>;

/** a draft: its name and what it is about, and how to build it into the group that bounces on the legs */
export interface Draft {
  id: ShipDesign;
  name: string;
  note: string;
  build(upper: Group, m: Shared): ShipParts;
}

const y = CENTRE_Y;
const add = <T extends Object3D>(o: T, parent: Object3D): T => (parent.add(o), o);
const mesh = (geo: ConstructorParameters<typeof Mesh>[0], mat: Material, parent: Object3D) => add(new Mesh(geo, mat), parent);

/** a body of revolution about the z axis from (radius, z) points, smoothed by a spline */
function lathe(profile: [number, number][], mat: Material, parent: Object3D, cut?: [number, Material]) {
  const pts = new SplineCurve(profile.map(([r, z]) => new Vector2(r, z))).getPoints(60);
  const put = (p: Vector2[], mt: Material) => {
    const m = mesh(new LatheGeometry(p, 32), mt, parent);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
  };
  if (cut) {
    const i = pts.findIndex((p) => p.y >= cut[0]);
    put(pts.slice(0, i + 1), mat);
    put(pts.slice(i), cut[1]);
  } else put(pts, mat);
  return (z: number) => {
    for (let i = 1; i < pts.length; i++) {
      if (pts[i].y >= z) {
        const a = pts[i - 1], b = pts[i];
        return a.x + ((b.x - a.x) * (z - a.y)) / (b.y - a.y || 1);
      }
    }
    return 0;
  };
}

/** a flame out of the back (−Z) of a pod, its base at z: a soft outer cone and a bright core */
function flame(pod: Group, z: number, r: number, len: number, m: Shared) {
  const geo = new ConeGeometry(r, len, 14, 1, true);
  geo.translate(0, len / 2, 0);
  const f = mesh(geo, m.flame, pod);
  f.rotation.x = -Math.PI / 2;
  f.position.z = z;
  const cg = new ConeGeometry(r * 0.5, len * 0.55, 10, 1, true);
  cg.translate(0, len * 0.275, 0);
  mesh(cg, m.core, f);
  return f;
}

interface LegStyle {
  strut: Material;
  r: number;
  foot: 'ball' | 'pad' | 'disc';
  footMat: Material;
  coil?: Material;
  /** a thinner second strut sliding out of the first (telescope) */
  telescope?: boolean;
}

/** a leg from the hull at top to the foot at (x, 0, z) */
function leg(x: number, z: number, top: Vector3, s: LegStyle, parent: Object3D) {
  const g = add(new Group(), parent);
  g.position.copy(top);
  const footY = s.foot === 'ball' ? 0.17 : s.foot === 'pad' ? 0.2 : 0.08;
  const along = new Vector3(x, footY, z).sub(top), len = along.length(), dir = along.clone().normalize();
  const strut = mesh(new CylinderGeometry(s.r, s.r, len * (s.telescope ? 0.6 : 1), 10), s.strut, g);
  strut.position.copy(along).multiplyScalar(s.telescope ? 0.3 : 0.5);
  strut.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir);
  if (s.telescope) {
    const inner = mesh(new CylinderGeometry(s.r * 0.6, s.r * 0.6, len * 0.5, 8), s.footMat, g);
    inner.position.copy(along).multiplyScalar(0.75);
    inner.quaternion.copy(strut.quaternion);
  }
  if (s.coil) {
    for (let i = 0; i < 3; i++) {
      const c = mesh(new TorusGeometry(s.r + 0.07, 0.045, 6, 14), s.coil, g);
      c.position.copy(along).multiplyScalar(0.3 + i * 0.16);
      c.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), dir);
    }
  }
  const foot = s.foot === 'ball' ? mesh(new SphereGeometry(0.3, 14, 10), s.footMat, g)
    : s.foot === 'pad' ? mesh(new SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), s.footMat, g)
    : mesh(new CylinderGeometry(0.42, 0.5, 0.16, 18), s.footMat, g);
  if (s.foot === 'ball') foot.scale.set(1.2, 0.6, 1.2);
  if (s.foot === 'pad') foot.scale.set(1, 0.55, 1.15);
  foot.position.copy(along);
  if (s.foot === 'pad') foot.position.y -= 0.2;
  return g;
}

/** a display face: a dark visor with two glowing eyes and rosy cheeks, looking along +Z of its group */
function face(at: Vector3, tilt: number, size: number, dark: Material, m: Shared, parent: Object3D) {
  const f = add(new Group(), parent);
  f.position.copy(at);
  f.rotation.x = tilt;
  f.scale.setScalar(size);
  const visor = mesh(new SphereGeometry(1, 24, 14), dark, f);
  visor.scale.set(0.56, 0.4, 0.22);
  const eyes: Mesh[] = [];
  for (const x of [-0.19, 0.19]) {
    const eye = mesh(new SphereGeometry(1, 12, 10), m.glow, f);
    eye.scale.set(0.075, 0.12, 0.05);
    eye.position.set(x, 0.05, 0.2);
    eye.userData.y = 0.12;
    eyes.push(eye);
    const cheek = mesh(new SphereGeometry(1, 10, 8), m.blush, f);
    cheek.scale.set(0.075, 0.04, 0.04);
    cheek.position.set(x * 1.75, -0.14, 0.16);
  }
  return eyes;
}

/** an antenna: a thin stalk with a warm light on top, its group's origin at the foot */
function antenna(at: Vector3, height: number, dark: Material, m: Shared, parent: Object3D) {
  const g = add(new Group(), parent);
  g.position.copy(at);
  const stalk = mesh(new CylinderGeometry(0.035, 0.05, height, 6), dark, g);
  stalk.position.y = height / 2;
  const bulb = mesh(new SphereGeometry(0.15, 12, 10), m.warm, g);
  bulb.position.y = height + 0.05;
  return { g, bulb };
}

const navLight = (at: Vector3, left: boolean, m: Shared, parent: Object3D, r = 0.15) => {
  const l = mesh(new SphereGeometry(r, 10, 8), left ? m.lightL : m.lightR, parent);
  l.position.copy(at);
  return l;
};

// ---------------------------------------------------------------------------------------------------------
// heute: the round retro rocket (0.1.8)

function buildToday(upper: Group, m: Shared): ShipParts {
  const hull = toon({ color: 0xf0e9da });
  const red = toon({ color: 0xe2553c });
  const teal = toon({ color: 0x46b3a8 });
  const dark = toon({ color: 0x353a44 });
  const window = toon({ color: 0x24344a });
  const NOSE_Z = 3.9;
  const radiusAt = lathe(
    [[0.95, -4.6], [1.3, -4.1], [1.58, -3.1], [1.74, -1.8], [1.8, 0], [1.74, 1.7], [1.52, 3.1], [1.12, 4.3], [0.8, 5.05], [0.48, 5.45], [0.001, 5.66]],
    hull, upper, [NOSE_Z, red],
  );
  // the tail: a dark bell with a soft glow inside
  const bell = mesh(new CylinderGeometry(0.95, 0.7, 0.5, 24, 1, true), dark, upper);
  bell.rotation.x = Math.PI / 2;
  bell.position.set(0, y, -4.75);
  const tailGlow = mesh(new SphereGeometry(0.66, 20, 10), m.glow, upper);
  tailGlow.scale.set(1, 1, 0.25);
  tailGlow.position.set(0, y, -4.75);
  // bands round the body
  const band = (z0: number, z1: number, mat: Material) => {
    const b = mesh(new CylinderGeometry(radiusAt(z1) + 0.025, radiusAt(z0) + 0.025, z1 - z0, 32, 1, true), mat, upper);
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
      const rim = mesh(new TorusGeometry(0.34, 0.08, 8, 20), teal, upper);
      rim.rotation.y = Math.PI / 2;
      rim.position.set(side * (r - 0.02), y + 0.2, z);
      const pane = mesh(new SphereGeometry(0.33, 16, 10), window, upper);
      pane.scale.set(0.2, 1, 1);
      pane.position.set(side * (r - 0.03), y + 0.2, z);
    }
  }
  // the bubble over the pilot, hinged at its back edge
  const cz = SEAT.z + 0.1, cr = 1.2, stretch = 1.25;
  const canopy = add(new Group(), upper);
  canopy.position.set(0, y + 1.3, cz - cr * stretch);
  const bubble = mesh(new SphereGeometry(cr, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), m.glass, canopy);
  bubble.scale.set(1, 0.95, stretch);
  bubble.position.z = cr * stretch;
  bubble.renderOrder = 2;
  const frame = mesh(new TorusGeometry(cr, 0.06, 6, 28, Math.PI), red, canopy);
  frame.rotation.y = Math.PI / 2;
  frame.scale.set(stretch, 0.95, 1);
  frame.position.z = cr * stretch;
  const rim = mesh(new TorusGeometry(cr, 0.1, 8, 32), red, upper);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, stretch, 1);
  rim.position.set(0, y + 1.3, cz);
  cockpit(dark, m, upper, y + 1.25, y + 1.45);
  const eyes = face(new Vector3(0, y + 0.3, 5.5), -0.4, 1, window, m, upper);
  // stubby round wings with a blinking light on each tip
  const navLights: Mesh[] = [];
  for (const side of [1, -1]) {
    const wing = mesh(new SphereGeometry(1, 24, 12), hull, upper);
    wing.scale.set(2.6, 0.26, 1.25);
    wing.position.set(side * 3.5, y - 0.35, -1.3);
    wing.rotation.z = side * 0.12;
    const stripe = mesh(new SphereGeometry(1, 20, 10), teal, upper);
    stripe.scale.set(0.45, 0.27, 1.05);
    stripe.position.set(side * 4.6, y - 0.22, -1.3);
    stripe.rotation.z = side * 0.12;
    const cap = mesh(new SphereGeometry(0.36, 14, 10), red, upper);
    cap.position.set(side * 6.0, y - 0.03, -1.3);
    navLights.push(navLight(new Vector3(side * 6.32, y - 0.03, -1.2), side > 0, m, upper));
  }
  // retro fins at the tail: a big one on top, two small ones below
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
    const f = mesh(finGeo, red, upper);
    f.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(0, 0, -1), out, new Vector3(out.y, -out.x, 0)));
    f.scale.setScalar(size);
    f.position.set(0, y, -2.5).addScaledVector(out, size === 1 ? 1.35 : 0.95);
  }
  const dot = mesh(new CylinderGeometry(0.28, 0.28, 0.36, 16), hull, upper);
  dot.rotation.z = Math.PI / 2;
  dot.position.set(0, y + 2.55, -4.15);
  const ant = antenna(new Vector3(0.35, y + 1.72, -0.6), 0.9, dark, m, upper);
  // engine pods beside the tail
  const pods: Group[] = [], flames: Mesh[] = [];
  for (const side of [1, -1]) {
    const pod = add(new Group(), upper);
    pod.position.set(side * 2.5, y + 0.1, -3.4);
    const shell = mesh(new CapsuleGeometry(0.72, 1.3, 6, 16), hull, pod);
    shell.rotation.x = Math.PI / 2;
    const nose = mesh(new SphereGeometry(0.74, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), red, pod);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.65;
    const ring = mesh(new TorusGeometry(0.74, 0.1, 8, 20), teal, pod);
    ring.position.z = -0.2;
    const nozzle = mesh(new CylinderGeometry(0.5, 0.68, 0.5, 16, 1, true), dark, pod);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -1.3;
    flames.push(flame(pod, -1.4, 0.55, 2.4, m));
    pods.push(pod);
  }
  const gear = GEAR.map(([x, z]) => leg(x, z, new Vector3(x * 0.55, y - 1.3, z), { strut: dark, r: 0.1, foot: 'ball', footMat: red, coil: teal }, upper));
  return { canopy, canopyLift: 1.05, pods, flames, gear, legHeight: y - 1.3, antenna: ant.g, bulb: ant.bulb, navLights, eyes };
}

/** a seat back and a small dashboard with lamps under the glass */
function cockpit(dark: Material, m: Shared, parent: Object3D, seatY: number, dashY: number) {
  const seatBack = mesh(new CapsuleGeometry(0.32, 0.4, 4, 10), dark, parent);
  seatBack.scale.set(1.2, 1, 0.5);
  seatBack.position.set(0, seatY, SEAT.z - 0.55);
  const dash = mesh(new CapsuleGeometry(0.12, 0.7, 4, 8), dark, parent);
  dash.rotation.z = Math.PI / 2;
  dash.position.set(0, dashY, SEAT.z + 1.1);
  for (const x of [-0.25, 0, 0.25]) {
    const lamp = mesh(new SphereGeometry(0.05, 8, 6), x === 0 ? m.warm : m.glow, parent);
    lamp.position.set(x, dashY + 0.11, SEAT.z + 1.05);
  }
}

// ---------------------------------------------------------------------------------------------------------
// A · Hummel: short, round and chubby, a big dome, ducted fans

function buildBumble(upper: Group, m: Shared): ShipParts {
  const hull = toon({ color: 0xf3ead8 });
  const stripe = toon({ color: 0xe07a3a });
  const dark = toon({ color: 0x353a44 });
  const window = toon({ color: 0x24344a });
  const radiusAt = lathe(
    [[0.7, -4.5], [1.25, -4.15], [1.62, -3.3], [1.82, -1.9], [1.86, -0.2], [1.8, 1.4], [1.6, 2.9], [1.25, 4.0], [0.8, 4.65], [0.001, 4.95]],
    hull, upper,
  );
  // three orange stripes round the middle and back
  for (const [z0, z1] of [[-3.05, -2.55], [-1.85, -1.35], [-0.65, -0.15]]) {
    const b = mesh(new CylinderGeometry(radiusAt(z1) + 0.03, radiusAt(z0) + 0.03, z1 - z0, 32, 1, true), stripe, upper);
    b.rotation.x = Math.PI / 2;
    b.position.set(0, y, (z0 + z1) / 2);
  }
  // a round tail with a soft glow
  const tail = mesh(new SphereGeometry(0.62, 18, 10), dark, upper);
  tail.scale.set(1, 1, 0.45);
  tail.position.set(0, y, -4.5);
  const tg = mesh(new SphereGeometry(0.45, 16, 8), m.glow, upper);
  tg.scale.set(1, 1, 0.3);
  tg.position.set(0, y, -4.72);
  // a small round fin on top, like an ear
  const fin = mesh(new SphereGeometry(1, 20, 12), stripe, upper);
  fin.scale.set(0.16, 0.95, 0.85);
  fin.position.set(0, y + 1.75, -3.2);
  fin.rotation.x = -0.35;
  // the big dome, hinged at the back
  const cr = 1.42;
  const canopy = add(new Group(), upper);
  canopy.position.set(0, y + 1.05, SEAT.z + 0.15 - cr * 1.12);
  const dome = mesh(new SphereGeometry(cr, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.glass, canopy);
  dome.scale.set(1, 1.08, 1.12);
  dome.position.z = cr * 1.12;
  dome.renderOrder = 2;
  const arc = mesh(new TorusGeometry(cr, 0.07, 6, 28, Math.PI), dark, canopy);
  arc.rotation.y = Math.PI / 2;
  arc.scale.set(1.12, 1.08, 1);
  arc.position.z = cr * 1.12;
  const rim = mesh(new TorusGeometry(cr, 0.13, 8, 32), stripe, upper);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 1.12, 1);
  rim.position.set(0, y + 1.05, SEAT.z + 0.15);
  cockpit(dark, m, upper, y + 1.2, y + 1.38);
  // the face low on the front, under the dome
  const eyes = face(new Vector3(0, y + 0.05, 4.72), -0.2, 1.25, window, m, upper);
  // two antennae, swinging together; the left bulb blinks
  const ant = add(new Group(), upper);
  ant.position.set(0, y + 1.55, -0.9);
  const a1 = antenna(new Vector3(0.45, 0, 0), 0.85, dark, m, ant), a2 = antenna(new Vector3(-0.45, 0, 0), 0.85, dark, m, ant);
  a1.g.rotation.z = -0.3;
  a2.g.rotation.z = 0.3;
  // ducted fans on stubby pylons: a fat ring with a hub and blades; the flame comes out of the ring's back
  const pods: Group[] = [], flames: Mesh[] = [], navLights: Mesh[] = [];
  for (const side of [1, -1]) {
    const pylon = mesh(new CapsuleGeometry(0.32, 1.5, 4, 12), hull, upper);
    pylon.rotation.z = Math.PI / 2;
    pylon.scale.set(1, 1, 1.9);
    pylon.position.set(side * 2.4, y - 0.1, -1.4);
    const pod = add(new Group(), upper);
    pod.position.set(side * 3.75, y - 0.1, -1.4);
    const duct = mesh(new CylinderGeometry(1.05, 1.05, 0.9, 28, 1, true), hull, pod);
    duct.rotation.x = Math.PI / 2;
    for (const z of [0.45, -0.45]) {
      const lip = mesh(new TorusGeometry(1.05, 0.14, 8, 28), z > 0 ? stripe : dark, pod);
      lip.position.z = z;
    }
    const inner = mesh(new CylinderGeometry(0.93, 0.93, 0.86, 28, 1, true), dark, pod);
    inner.rotation.x = Math.PI / 2;
    const hub = mesh(new SphereGeometry(0.26, 14, 10), stripe, pod);
    hub.scale.set(1, 1, 1.6);
    for (let i = 0; i < 4; i++) {
      const blade = mesh(new BoxGeometry(0.08, 0.85, 0.22), dark, pod);
      blade.rotation.z = (i * Math.PI) / 2 + 0.4;
      blade.rotation.y = 0.35;
      blade.position.set(Math.sin(-blade.rotation.z) * 0.5, Math.cos(blade.rotation.z) * 0.5, 0);
    }
    flames.push(flame(pod, -0.45, 0.8, 1.6, m));
    navLights.push(navLight(new Vector3(side * 1.2, 0, 0), side > 0, m, pod, 0.13));
    pods.push(pod);
  }
  // short chubby legs with round pads
  const gear = GEAR.map(([x, z]) => leg(x, z, new Vector3(x * 0.5, y - 1.2, z * 0.92), { strut: dark, r: 0.16, foot: 'pad', footMat: stripe }, upper));
  return { canopy, canopyLift: 1.1, pods, flames, gear, legHeight: y - 1.2, antenna: ant, bulb: a1.bulb, navLights, eyes };
}

// ---------------------------------------------------------------------------------------------------------
// B · Feldwagen: an expedition truck that flies

/** a box with rounded edges along z, centred on its middle */
function roundBox(w: number, h: number, len: number, r: number, mat: Material, parent: Object3D) {
  const s = new Shape();
  const x = w / 2 - r, yy = h / 2 - r;
  s.moveTo(-x, -h / 2);
  s.lineTo(x, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -yy);
  s.lineTo(w / 2, yy);
  s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
  s.lineTo(-x, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, yy);
  s.lineTo(-w / 2, -yy);
  s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const b = 0.12;
  const geo = new ExtrudeGeometry(s, { depth: len - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 6 });
  geo.translate(0, 0, -(len - 2 * b) / 2);
  return mesh(geo, mat, parent);
}

function buildTruck(upper: Group, m: Shared): ShipParts {
  const hull = toon({ color: 0xeeeae2 });
  const orange = toon({ color: 0xe07a3a });
  const dark = toon({ color: 0x353a44 });
  const steel = toon({ color: 0x8a96a3 });
  const window = toon({ color: 0x24344a });
  const crate = toon({ color: 0x5f8f6a });
  // the main box behind the cab, and a lower nose in front
  // the main box behind the cab, and a lower nose under and before it
  const box = roundBox(3.3, 2.5, 5.7, 0.7, hull, upper);
  box.position.set(0, y + 0.15, -2.05);
  const nose = roundBox(3.0, 2.0, 4.3, 0.6, hull, upper);
  nose.position.set(0, y - 0.05, 2.85);
  // orange stripes along the sides and hazard chevrons at the back
  for (const side of [1, -1]) {
    const st = mesh(new BoxGeometry(0.06, 0.35, 5.0), orange, upper);
    st.position.set(side * 1.68, y - 0.2, -2.1);
    const sn = mesh(new BoxGeometry(0.06, 0.35, 3.6), orange, upper);
    sn.position.set(side * 1.53, y - 0.2, 2.8);
  }
  for (let i = 0; i < 4; i++) {
    const ch = mesh(new BoxGeometry(0.42, 0.12, 0.06), i % 2 ? dark : orange, upper);
    ch.position.set(-0.9 + i * 0.6, y - 0.6, -4.96);
    ch.rotation.z = 0.6;
  }
  // a cargo hatch at the back
  const hatch = roundBox(2.0, 1.4, 0.16, 0.25, dark, upper);
  hatch.position.set(0, y + 0.35, -4.95);
  const handle = mesh(new BoxGeometry(0.6, 0.08, 0.1), orange, upper);
  handle.position.set(0, y + 0.15, -5.06);
  // the raised glass cab over the pilot on top of the nose, hinged at its back edge
  const canopy = add(new Group(), upper);
  canopy.position.set(0, y + 0.95, SEAT.z - 1.5);
  const cab = mesh(new SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.glass, canopy);
  cab.scale.set(1.3, 1.65, 1.6);
  cab.position.z = 1.6;
  cab.renderOrder = 2;
  const roofBar = mesh(new TorusGeometry(1, 0.06, 6, 28, Math.PI), dark, canopy);
  roofBar.rotation.y = Math.PI / 2;
  roofBar.scale.set(1.6, 1.65, 1);
  roofBar.position.z = 1.6;
  const cabRim = mesh(new TorusGeometry(1, 0.1, 8, 32), dark, upper);
  cabRim.rotation.x = Math.PI / 2;
  cabRim.scale.set(1.3, 1.6, 1);
  cabRim.position.set(0, y + 0.95, SEAT.z + 0.1);
  cockpit(dark, m, upper, y + 1.2, y + 1.15);
  // headlights for eyes in a dark grille on the nose
  const grille = roundBox(2.0, 0.75, 0.2, 0.3, window, upper);
  grille.position.set(0, y - 0.15, 5.0);
  const eyes: Mesh[] = [];
  for (const x of [-0.55, 0.55]) {
    const eye = mesh(new BoxGeometry(0.5, 0.36, 0.06), m.glow, upper);
    eye.position.set(x, y - 0.12, 5.13);
    eye.userData.y = 1;
    eyes.push(eye);
    const cheek = mesh(new SphereGeometry(1, 10, 8), m.blush, upper);
    cheek.scale.set(0.12, 0.05, 0.03);
    cheek.position.set(x * 1.75, y - 0.42, 5.1);
  }
  const bumper = mesh(new CapsuleGeometry(0.14, 2.6, 4, 10), orange, upper);
  bumper.rotation.z = Math.PI / 2;
  bumper.position.set(0, y - 0.95, 5.05);
  // a roof rack with crates, and a mast with a small dish and a light
  for (const x of [-1.3, 1.3]) {
    const rail = mesh(new BoxGeometry(0.1, 0.1, 4.6), steel, upper);
    rail.position.set(x, y + 1.62, -2.0);
  }
  for (const [x, z, s] of [[-0.6, -1.4, 1], [0.5, -2.9, 0.85], [-0.55, -3.7, 0.7]] as const) {
    const c = mesh(new BoxGeometry(1.0 * s, 0.6 * s, 0.9 * s), crate, upper);
    c.position.set(x, y + 1.4 + 0.3 * s, z);
  }
  const ant = add(new Group(), upper);
  ant.position.set(0.85, y + 1.45, -0.4);
  const mast = mesh(new CylinderGeometry(0.05, 0.06, 0.8, 6), dark, ant);
  mast.position.y = 0.4;
  const dish = mesh(new SphereGeometry(0.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.6), steel, ant);
  dish.position.y = 0.85;
  dish.rotation.x = 1.1;
  const bulb = mesh(new SphereGeometry(0.12, 10, 8), m.warm, ant);
  bulb.position.set(0, 1.0, 0.2);
  // straight stubby wings, a nacelle at each tip (it swivels clear of the wing and the ground)
  const pods: Group[] = [], flames: Mesh[] = [], navLights: Mesh[] = [];
  for (const side of [1, -1]) {
    const wing = roundBox(3.6, 0.42, 2.3, 0.2, hull, upper);
    wing.position.set(side * 3.2, y + 0.35, -2.2);
    const band = roundBox(0.5, 0.46, 2.34, 0.2, orange, upper);
    band.position.set(side * 4.45, y + 0.35, -2.2);
    const pod = add(new Group(), upper);
    pod.position.set(side * 5.3, y + 0.35, -2.2);
    const shell = mesh(new CylinderGeometry(0.6, 0.6, 1.8, 20), hull, pod);
    shell.rotation.x = Math.PI / 2;
    const intake = mesh(new TorusGeometry(0.6, 0.12, 8, 20), orange, pod);
    intake.position.z = 0.9;
    const fan = mesh(new CylinderGeometry(0.5, 0.5, 0.1, 18), dark, pod);
    fan.rotation.x = Math.PI / 2;
    fan.position.z = 0.85;
    const nozzle = mesh(new CylinderGeometry(0.42, 0.58, 0.45, 18, 1, true), dark, pod);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -1.1;
    flames.push(flame(pod, -1.3, 0.45, 2.0, m));
    navLights.push(navLight(new Vector3(side * 0.66, 0, 0.2), side > 0, m, pod, 0.13));
    pods.push(pod);
  }
  // telescopic legs with flat feet
  const gear = GEAR.map(([x, z]) => leg(x, z, new Vector3(x * 0.6, y - 1.1, z * 0.9), { strut: steel, r: 0.13, foot: 'disc', footMat: dark, telescope: true }, upper));
  return { canopy, canopyLift: 0.95, pods, flames, gear, legHeight: y - 1.1, antenna: ant, bulb, navLights, eyes };
}

// ---------------------------------------------------------------------------------------------------------
// C · Rochen: a flat lifting body with wide blended wings

function buildRay(upper: Group, m: Shared): ShipParts {
  const hull = toon({ color: 0xf0ebe0 });
  const teal = toon({ color: 0x3f9f97 });
  const deep = toon({ color: 0x2d6f73 });
  const coral = toon({ color: 0xe2643c });
  const dark = toon({ color: 0x353a44 });
  const window = toon({ color: 0x24344a });
  // the body: a long flattened egg; the wings: a wide flat one blended into it, darker on top
  const body = mesh(new SphereGeometry(1, 36, 18), hull, upper);
  body.scale.set(2.0, 1.05, 5.5);
  body.position.set(0, y, 0.3);
  const wing = mesh(new SphereGeometry(1, 40, 14), hull, upper);
  wing.scale.set(6.0, 0.36, 2.7);
  wing.position.set(0, y - 0.2, -1.5);
  const top = mesh(new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), teal, upper);
  top.scale.set(5.6, 0.34, 2.35);
  top.position.set(0, y - 0.13, -1.6);
  // stripes along the back
  for (const x of [-0.75, 0.75]) {
    const s = mesh(new SphereGeometry(1, 20, 10), deep, upper);
    s.scale.set(0.22, 0.4, 3.2);
    s.position.set(x, y + 0.72, -1.2);
  }
  // winglets at the tips, leaning out, with the lights
  const navLights: Mesh[] = [];
  for (const side of [1, -1]) {
    const wl = mesh(new SphereGeometry(1, 16, 10), coral, upper);
    wl.scale.set(0.12, 0.75, 0.9);
    wl.position.set(side * 5.85, y + 0.25, -1.9);
    wl.rotation.z = -side * 0.35;
    navLights.push(navLight(new Vector3(side * 6.05, y - 0.15, -1.1), side > 0, m, upper));
  }
  // two small canted fins at the back
  for (const side of [1, -1]) {
    const f = mesh(new SphereGeometry(1, 16, 10), coral, upper);
    f.scale.set(0.1, 0.8, 0.95);
    f.position.set(side * 0.9, y + 1.1, -4.0);
    f.rotation.set(-0.45, 0, -side * 0.4);
  }
  // the long bubble, hinged at its back
  const canopy = add(new Group(), upper);
  canopy.position.set(0, y + 0.85, SEAT.z - 1.55);
  const bubble = mesh(new SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.glass, canopy);
  bubble.scale.set(1.15, 1.45, 2.3);
  bubble.position.z = 1.7;
  bubble.renderOrder = 2;
  // no frame over the middle: the cockpit camera sits just under the glass and would look through it
  const rim = mesh(new TorusGeometry(1, 0.1, 8, 32), coral, upper);
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1.15, 2.3, 1);
  rim.position.set(0, y + 0.85, SEAT.z + 0.15);
  cockpit(dark, m, upper, y + 1.15, y + 1.2);
  // a wide, low face at the front edge
  const eyes = face(new Vector3(0, y - 0.15, 5.55), -0.15, 1.15, window, m, upper);
  const ant = antenna(new Vector3(0, y + 0.95, -2.6), 0.75, dark, m, upper);
  // slim nacelles in the trailing edge
  const pods: Group[] = [], flames: Mesh[] = [];
  for (const side of [1, -1]) {
    const pod = add(new Group(), upper);
    pod.position.set(side * 2.7, y - 0.05, -4.2);
    const shell = mesh(new CapsuleGeometry(0.5, 1.5, 6, 16), hull, pod);
    shell.rotation.x = Math.PI / 2;
    const band = mesh(new TorusGeometry(0.52, 0.08, 8, 20), coral, pod);
    band.position.z = 0.4;
    const nozzle = mesh(new CylinderGeometry(0.36, 0.48, 0.4, 16, 1, true), dark, pod);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = -1.2;
    flames.push(flame(pod, -1.35, 0.4, 2.4, m));
    pods.push(pod);
  }
  // slim legs with small balls
  const gear = GEAR.map(([x, z]) => leg(x, z, new Vector3(x * 0.75, y - 0.45, z), { strut: dark, r: 0.08, foot: 'ball', footMat: coral }, upper));
  return { canopy, canopyLift: 0.9, pods, flames, gear, legHeight: y - 0.45, antenna: ant.g, bulb: ant.bulb, navLights, eyes };
}

export const SHIP_DRAFTS: Draft[] = [
  { id: 'heute', name: 'Retro-Rakete', note: 'der Platzhalter von 0.1.8 bis 0.1.20', build: buildToday },
  { id: 'A', name: 'Hummel', note: 'rund und kurz, große Kuppel, Mantelpropeller', build: buildBumble },
  { id: 'B', name: 'Feldwagen', note: 'Geländewagen mit Glaskabine und Dachgepäck', build: buildTruck },
  { id: 'C', name: 'Rochen', note: 'flach, breite Flügel, lange Kanzel', build: buildRay },
];
