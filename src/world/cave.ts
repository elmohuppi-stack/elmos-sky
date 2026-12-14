// The cave (Phase 5, Höhlen-Test): a dome of stone on the ground with an opening facing the start site, a ring of
// stones round the opening, and a machine at the back of the room. The dome is a shell the walker can enter
// through the opening; its walls are colliders (spheres, as for the finds) so the walker cannot pass them. The
// machine is switched on by E in front of it (main.ts), with an energy crystal. Placement is data (src/data/cave/).
import { AdditiveBlending, BoxGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import type { CaveData, PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import type { Collider, Shell } from '../player/walker';
import { toon } from '../render/toon';
import { frameOf, spotAt } from './place';

/** half the opening's angle, rad (about 2.2 m wide at the room's radius) */
const OPENING = 0.22;

export class Cave {
  readonly group = new Group();
  /** the spot at the entrance, planet frame */
  readonly entrance: Vector3;
  /** the machine, planet frame: E in front of it switches it on */
  readonly machine: Vector3;
  /** the walls and the machine, for walking */
  readonly colliders: Collider[] = [];
  /** the dome, for the camera: it must not look through the stone */
  readonly shells: Shell[];
  private glow: MeshBasicMaterial;
  /** the lamp in the room's roof and its halo (Phase 5): the room is lit by it, and it brightens with the machine */
  private lamp: MeshBasicMaterial;
  private halo: MeshBasicMaterial;
  /** the machine is on (it has been given an energy crystal) */
  on = false;

  constructor(p: PlanetData, ground: Ground, data: CaveData, sites: SiteData[]) {
    const frame = frameOf(p, sites)!;
    const spot = spotAt(p, ground, frame, data.east, data.north);
    const startPos = spotAt(p, ground, frame, 0, 0).pos;
    this.entrance = spot.pos.clone();
    // inward: horizontal, from the cave towards the start site (the opening faces there)
    const up = spot.dir.clone();
    const fwd = startPos.clone().sub(spot.pos);
    fwd.sub(up.clone().multiplyScalar(fwd.dot(up))).normalize();
    const side = new Vector3().crossVectors(up, fwd).normalize();
    const basis = new Matrix4().makeBasis(side, up, fwd);
    const q = new Quaternion().setFromRotationMatrix(basis);
    this.group.position.copy(spot.pos).addScaledVector(up, -0.2);
    this.group.quaternion.copy(q);

    const R = data.room;
    const stone = toon({ color: 0x4f5570 });
    // the inside of the dome is a little lighter than the outside, so the room reads by its lamp
    const dark = toon({ color: 0x2b3040, side: DoubleSide });
    const inner = toon({ color: 0x3d4660, side: DoubleSide });
    // the dome: a hemisphere shell with its opening towards +Z (phi of pi/2 is +Z in three.js)
    const dome = new Mesh(
      new SphereGeometry(R, 32, 16, Math.PI / 2 + OPENING, Math.PI * 2 - 2 * OPENING, 0, Math.PI / 2),
      dark,
    );
    dome.position.y = 0.2;
    this.group.add(dome);
    // the inside: the same shape, a little smaller, in the lighter stone; it shows where the lamp falls
    const shell = new Mesh(
      new SphereGeometry(R - 0.05, 32, 16, Math.PI / 2 + OPENING, Math.PI * 2 - 2 * OPENING, 0, Math.PI / 2),
      inner,
    );
    shell.position.y = 0.2;
    this.group.add(shell);
    // the lamp: a crystal hanging from the roof, with a soft halo round it (additive, no shadow)
    this.lamp = new MeshBasicMaterial({ color: 0x6a8f9a });
    this.halo = new MeshBasicMaterial({ color: 0x8ff0ff, transparent: true, opacity: 0.16, depthWrite: false, blending: AdditiveBlending });
    const crystal = new Mesh(new SphereGeometry(0.22, 12, 8), this.lamp);
    crystal.position.set(0, R * 0.72, -R * 0.2);
    this.group.add(crystal);
    const halo = new Mesh(new SphereGeometry(1.1, 16, 10), this.halo);
    halo.position.copy(crystal.position);
    halo.castShadow = false;
    this.group.add(halo);
    // the stones round the opening
    for (const s of [-1, 1]) {
      const post = new Mesh(new BoxGeometry(0.7, 3.2, 0.7), stone);
      post.position.set(s * (R * Math.sin(OPENING) + 0.1), 1.7, R * Math.cos(OPENING));
      this.group.add(post);
    }
    const lintel = new Mesh(new BoxGeometry(2.9, 0.6, 0.8), stone);
    lintel.position.set(0, 3.4, R * Math.cos(OPENING) + 0.1);
    this.group.add(lintel);

    // the machine: a block with a glowing top at the back of the room
    this.glow = new MeshBasicMaterial({ color: 0x2a5560 });
    const block = new Mesh(new BoxGeometry(1.4, 1.1, 0.9), stone);
    block.position.set(0, 0.55, -data.machine);
    this.group.add(block);
    const top = new Mesh(new BoxGeometry(1.0, 0.08, 0.6), this.glow);
    top.position.set(0, 1.12, -data.machine);
    this.group.add(top);
    this.group.traverse((o) => {
      if (o instanceof Mesh) o.castShadow = true;
    });

    // walls: spheres on the ring of the room, except at the opening
    const walls = 14;
    for (let i = 0; i < walls; i++) {
      const a = (i / walls) * Math.PI * 2 + Math.PI / walls;
      // a is measured from +Z (the opening): the wrapped angle to it
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < OPENING + 0.35) continue;
      this.colliders.push({ center: this.local(Math.sin(a) * (R + 0.2), 1.0, Math.cos(a) * (R + 0.2)), radius: 1.0 });
    }
    this.colliders.push({ center: this.local(0, 0.5, -data.machine), radius: 1.0 });
    this.machine = this.local(0, 0.5, -data.machine);
    // the dome for the camera: its centre is the dome's (0, 0.2, 0), its opening faces +Z (fwd)
    this.shells = [{ center: this.local(0, 0.2, 0), radius: R, up: up.clone().normalize(), open: fwd.clone().normalize(), openCos: Math.cos(OPENING) }];
  }

  /** a point in the cave's own frame (metres), in the planet frame */
  private local(x: number, y: number, z: number): Vector3 {
    const m = new Matrix4().compose(this.group.position, this.group.quaternion, new Vector3(1, 1, 1));
    return new Vector3(x, y, z).applyMatrix4(m);
  }

  /** switches the machine on or off, and its top glows */
  setOn(on: boolean) {
    this.on = on;
    this.glow.color.set(on ? 0x8ff0ff : 0x2a5560);
    // the lamp is always on, a little brighter with the machine
    this.lamp.color.set(on ? 0xc8ffff : 0x6a8f9a);
    this.halo.opacity = on ? 0.26 : 0.16;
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
