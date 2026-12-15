// The mining laser (GDD, section 6): the tool in the right hand and the beam it throws at a deposit. The beam is a
// thin bright core inside a wider coloured glow (a WebGL line is one pixel wide at any distance, so it is built
// from cylinders), it ends in a hot spot on the deposit, and it swells and flickers the nearer the deposit is to
// giving way. The tool is a small grey device with a glowing mouth, drawn while it is in hand, on foot: in the first
// person held before the eye, in the other views in the figure's right hand (src/player/avatar.ts), its arm reaching out.
import { AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { toon } from '../render/toon';
import type { ResourceId } from '../data/resources';

const Y = new Vector3(0, 1, 0);

/** the beam's colour by what it cuts: a hot red for stone, green for the living, a pale pink for crystal */
export const BEAM_COLOR: Record<ResourceId, number> = { mineral: 0xff5a3c, bio: 0x7dff8a, kristall: 0xff9af0 };

/** the tool's length (m); its mouth is where the beam starts */
const TOOL_LEN = 0.26;

const CORE_R = 0.007;
const GLOW_R = 0.028;

function additive(color: number, opacity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false });
}

export class MiningLaser {
  readonly group = new Group();
  private readonly core: Mesh;
  private readonly glow: Mesh;
  private readonly spot: Mesh;
  private readonly tool = new Group();
  private readonly mouth: Mesh;
  private readonly dir = new Vector3();
  private readonly quat = new Quaternion();
  private t = 0;

  constructor() {
    // a cylinder one metre long from its base up the Y axis, scaled to the beam's length
    const geo = new CylinderGeometry(1, 1, 1, 10, 1, true);
    geo.translate(0, 0.5, 0);
    this.core = new Mesh(geo, additive(0xffffff, 0.95));
    this.glow = new Mesh(geo, additive(0xff5a3c, 0.4));
    this.spot = new Mesh(new SphereGeometry(1, 14, 10), additive(0xff5a3c, 0.8));
    for (const m of [this.core, this.glow, this.spot]) {
      m.renderOrder = 3;
      m.frustumCulled = false;
      m.visible = false;
      this.group.add(m);
    }
    // the tool: a barrel with a grip and a glowing mouth, lying along +Y (turned to the aim in place())
    const body = toon({ color: 0x5b6670 });
    const trim = toon({ color: 0xffb36b });
    const barrel = new Mesh(new CylinderGeometry(0.022, 0.03, TOOL_LEN * 0.8, 8), body);
    barrel.position.y = TOOL_LEN * 0.4;
    const grip = new Mesh(new CylinderGeometry(0.022, 0.02, 0.1, 6), body);
    grip.position.set(0, 0.07, -0.04);
    grip.rotation.x = -0.35;
    const ring = new Mesh(new CylinderGeometry(0.034, 0.034, 0.018, 8), trim);
    ring.position.y = TOOL_LEN * 0.72;
    this.mouth = new Mesh(new SphereGeometry(0.02, 10, 8), additive(0xff5a3c, 0.9));
    this.mouth.position.y = TOOL_LEN;
    this.tool.add(barrel, grip, ring, this.mouth);
    this.tool.visible = false;
    this.tool.traverse((o) => (o.frustumCulled = false));
    this.group.add(this.tool);
  }

  /**
   * every frame: hand is the tool's place (planet frame), aim a point it points at when idle (the direction of
   * the view), and beam the deposit being cut (or null). have says whether the tool is in hand and shown; over
   * draws the beam over the figure's own body (third and second person, where the figure would hide it).
   */
  update(dt: number, have: boolean, hand: Vector3, aim: Vector3, beam: { to: Vector3; color: number; progress: number } | null, over = false) {
    this.t += dt;
    this.tool.visible = have;
    for (const m of [this.core, this.glow, this.spot]) {
      m.visible = have && !!beam;
      (m.material as MeshBasicMaterial).depthTest = !over;
    }
    if (!have) return;
    // the tool points at the deposit while cutting, else along the view
    this.dir.subVectors(beam ? beam.to : aim, hand);
    const len = this.dir.length();
    if (len < 1e-4) return;
    this.dir.divideScalar(len);
    this.quat.setFromUnitVectors(Y, this.dir);
    this.tool.position.copy(hand).addScaledVector(this.dir, -TOOL_LEN);
    this.tool.quaternion.copy(this.quat);
    const mouthMat = this.mouth.material as MeshBasicMaterial;
    if (!beam) {
      mouthMat.opacity = 0.35;
      return;
    }
    // the beam: from the mouth to the deposit; it flickers faster and swells as the cut goes on
    const p = beam.progress;
    const flick = 0.75 + 0.25 * Math.abs(Math.sin(this.t * (24 + 30 * p)));
    const swell = 1 + 0.9 * p;
    for (const m of [this.core, this.glow]) {
      m.position.copy(hand);
      m.quaternion.copy(this.quat);
    }
    this.core.scale.set(CORE_R * swell * flick, len, CORE_R * swell * flick);
    this.glow.scale.set(GLOW_R * swell * flick, len, GLOW_R * swell * flick);
    (this.glow.material as MeshBasicMaterial).color.setHex(beam.color);
    (this.glow.material as MeshBasicMaterial).opacity = 0.3 + 0.2 * flick;
    // the hot spot on the deposit
    this.spot.position.copy(beam.to);
    this.spot.scale.setScalar((0.11 + 0.16 * p) * (0.8 + 0.3 * flick));
    (this.spot.material as MeshBasicMaterial).color.setHex(beam.color);
    mouthMat.color.setHex(beam.color);
    mouthMat.opacity = 0.9;
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as { dispose(): void }).dispose();
      }
    });
    this.group.removeFromParent();
  }
}
