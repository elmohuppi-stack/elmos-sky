// The puzzles' places on their bodies (Phase 6, data/puzzles.ts): the observatory on Pip (four pillars round a
// sight column) and the shadow ruin on Dorn (a standing stone, and a sign on the ground that shows only while the
// stone's shadow lies on it). Placeholders from basic shapes, like the other things on the bodies. The logic is in
// systems/puzzles.ts; main.ts decides when the sign shows.
import { BoxGeometry, CylinderGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, OctahedronGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';
import { OBSERVATORY, RESONANZ, RUIN } from '../data/puzzles';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import type { Dir } from '../gen/vec';
import type { Collider } from '../player/walker';
import { toon } from '../render/toon';
import { Resonance } from '../systems/resonance';
import { frameOf, spotAt, type Spot } from './place';

const v3 = (d: Dir) => new Vector3(d.x, d.y, d.z).normalize();

/** a rotation with +Y up along `up` (any turn about it) */
function standing(up: Vector3): Quaternion {
  const fwd = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0).cross(up).normalize() : new Vector3(1, 0, 0).cross(up).normalize();
  const x = new Vector3().crossVectors(up, fwd).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, up, fwd));
}

/** one crystal of the resonance field: where it stands, its glow (the core) and the seconds it glows on */
interface Crystal {
  spot: Spot;
  core: MeshBasicMaterial;
  left: number;
}

export class PuzzleView {
  readonly group = new Group();
  readonly colliders: Collider[] = [];
  /** the sign on Dorn: shown only while the shadow lies on it */
  private sign: Group | null = null;
  /** the crystals of the resonance field on Glas (empty on the other bodies) */
  readonly crystals: Crystal[] = [];
  /** the field has answered: its crystals glow for good */
  private solved = false;

  constructor(planet: PlanetData, ground: Ground, sites: SiteData[] = []) {
    if (planet.id === 'pip') this.observatory(planet, ground);
    if (planet.id === 'dorn') this.ruin(planet, ground);
    if (planet.id === RESONANZ.body) this.resonance(planet, ground, sites);
  }

  /** the crystal nearest the pulse's origin (planet frame) within reach, or null */
  nearCrystal(origin: Vector3): number | null {
    return Resonance.near(this.crystals.map((c) => c.spot.pos.distanceTo(origin)), RESONANZ.reach);
  }

  /** the crystal k rings: its core glows for a few seconds */
  ring(k: number) {
    const c = this.crystals[k];
    if (c) c.left = 4;
  }

  /** the field has answered: all crystals glow for good */
  solve() {
    this.solved = true;
    for (const c of this.crystals) c.left = 0;
  }

  /** every frame: the glow of each crystal fades */
  update(dt: number) {
    for (const c of this.crystals) {
      c.left = Math.max(0, c.left - dt);
      const on = this.solved ? 1 : c.left / 4;
      c.core.color.setRGB(0.45 * on, 0.9 * on, 1 * on);
    }
  }

  /** the sign shows (true) while the stone's shadow lies on it */
  setSignLit(lit: boolean) {
    if (this.sign) this.sign.visible = lit;
  }

  private place(planet: PlanetData, ground: Ground, dir: Dir): Vector3 {
    return v3(dir).multiplyScalar(planet.radius + ground.height(v3(dir)));
  }

  private observatory(planet: PlanetData, ground: Ground) {
    const foot = this.place(planet, ground, OBSERVATORY.dir);
    const up = v3(OBSERVATORY.dir);
    const stone = toon({ color: 0x9fa6b8 });
    const dark = toon({ color: 0x2a2e3a });
    const g = new Group();
    // four pillars round the sight, 4 m away on the ground
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pillar = new Mesh(new CylinderGeometry(0.45, 0.5, 3.2, 12), stone);
      pillar.position.set(Math.cos(a) * 4, 1.6, Math.sin(a) * 4);
      g.add(pillar);
    }
    // the sight column with its slot
    const column = new Mesh(new CylinderGeometry(0.9, 1, 3.6, 16), stone);
    column.position.set(0, 1.8, 0);
    g.add(column);
    const slot = new Mesh(new BoxGeometry(0.25, 1.6, 1.2), dark);
    slot.position.set(0, 2.1, 0.85);
    g.add(slot);
    g.position.copy(foot);
    g.quaternion.copy(standing(up));
    this.group.add(g);
    this.colliders.push({ center: foot.clone().addScaledVector(up, 1.0), radius: 1.1 });
  }

  /**
   * the resonance field on Glas (data/puzzles.ts RESONANZ): a ring of four crystals on stone plinths, placed in metres
   * from the start site like the other things put there. Each crystal is a shape of ice with a glowing core.
   */
  private resonance(planet: PlanetData, ground: Ground, sites: SiteData[]) {
    const frame = frameOf(planet, sites);
    if (!frame) return;
    const ice = toon({ color: 0xbfeeff });
    const stone = toon({ color: 0x7d93ab });
    for (const k of RESONANZ.kristalle) {
      const spot = spotAt(planet, ground, frame, k.east, k.north);
      const up = spot.dir.clone();
      const g = new Group();
      const plinth = new Mesh(new CylinderGeometry(0.9, 1, 0.5, 12), stone);
      plinth.position.y = 0.25;
      g.add(plinth);
      const crystal = new Mesh(new OctahedronGeometry(1, 0), ice);
      crystal.scale.set(0.6, 1.5, 0.6);
      crystal.position.y = 1.6;
      g.add(crystal);
      const core = new MeshBasicMaterial({ color: 0x000000 });
      const glow = new Mesh(new SphereGeometry(0.22, 8, 6), core);
      glow.position.y = 1.6;
      g.add(glow);
      g.position.copy(spot.pos);
      g.quaternion.copy(standing(up));
      this.group.add(g);
      this.colliders.push({ center: spot.pos.clone().addScaledVector(up, 0.8), radius: 1.0 });
      this.crystals.push({ spot, core, left: 0 });
    }
  }

  private ruin(planet: PlanetData, ground: Ground) {
    const foot = this.place(planet, ground, RUIN.dir);
    const up = v3(RUIN.dir);
    const stone = toon({ color: 0x8c6a4e });
    const g = new Group();
    // the standing stone, a tall worn column
    const column = new Mesh(new CylinderGeometry(RUIN.radius * 0.85, RUIN.radius, RUIN.height, 12), stone);
    column.position.set(0, RUIN.height / 2, 0);
    g.add(column);
    g.position.copy(foot);
    g.quaternion.copy(standing(up));
    this.group.add(g);
    this.colliders.push({ center: foot.clone().addScaledVector(up, 1.2), radius: RUIN.radius + 0.3 });
    // the sign: five strokes lying on the sand where the shadow falls
    const at = this.place(planet, ground, RUIN.sign);
    const sy = v3(RUIN.sign);
    const sign = new Group();
    const mark = toon({ color: 0xffd98a, emissive: 0x6a4a10 });
    for (let i = 0; i < 5; i++) {
      const stroke = new Mesh(new BoxGeometry(0.22, 0.04, 1.3), mark);
      stroke.position.set((i - 2) * 0.55, 0.05, 0);
      stroke.rotation.y = i % 2 === 0 ? 0.3 : -0.3;
      sign.add(stroke);
    }
    sign.position.copy(at);
    sign.quaternion.copy(standing(sy));
    sign.visible = false;
    this.sign = sign;
    this.group.add(sign);
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
      }
    });
    this.group.removeFromParent();
  }
}
