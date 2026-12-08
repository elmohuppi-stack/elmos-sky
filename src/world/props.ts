// Things on the ground around the crash site: the wreck of the player's ship, a Cartographers' stele as
// the first landmark, and scattered rocks for a sense of distance and speed. Placeholders from basic shapes
// (OPEN_QUESTIONS, no. 6); the real scattering per chunk comes in phase 3.
import {
  BoxGeometry, CapsuleGeometry, CylinderGeometry, DodecahedronGeometry, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, Object3D, Quaternion, SphereGeometry, Vector3,
} from 'three';
import type { PlanetData, SiteData } from '../data/types';
import type { Ground } from '../gen/height';
import { rng } from '../gen/noise';
import type { Collider } from '../player/walker';
import { toon } from '../render/toon';

export interface Props {
  group: Group;
  colliders: Collider[];
}

const Y = new Vector3(0, 1, 0);

/** ground point and a local frame (x east, y up, z south) at a direction near pos */
function placeAt(p: PlanetData, ground: Ground, dir: Vector3) {
  const up = dir.clone().normalize();
  const pos = up.clone().multiplyScalar(p.radius + ground.height(up));
  const east = new Vector3(0, 1, 0).cross(up);
  if (east.lengthSq() < 1e-8) east.set(1, 0, 0);
  east.normalize();
  const north = up.clone().cross(east);
  return { pos, up, east, north };
}

/** a direction offset by metres east and north of a site */
function offset(p: PlanetData, site: SiteData, east: number, north: number): Vector3 {
  const up = new Vector3(site.dir.x, site.dir.y, site.dir.z).normalize();
  const e = new Vector3(0, 1, 0).cross(up).normalize();
  const nn = up.clone().cross(e);
  return up.addScaledVector(e, east / p.radius).addScaledVector(nn, north / p.radius).normalize();
}

/** orient an object so its +Y is up, then turn it by yaw (rad) and tilt it */
function orient(o: Object3D, up: Vector3, yaw: number, tiltX = 0, tiltZ = 0) {
  o.quaternion.setFromUnitVectors(Y, up);
  o.quaternion.multiply(new Quaternion().setFromAxisAngle(Y, yaw));
  if (tiltX) o.rotateX(tiltX);
  if (tiltZ) o.rotateZ(tiltZ);
}

function wreck(): { obj: Group; spheres: [number, number, number, number][] } {
  const hull = toon({ color: 0xd9d4c8 });
  const accent = toon({ color: 0xe07a3a });
  const dark = toon({ color: 0x3a3f48 });
  const glass = toon({ color: 0x24344a });
  const g = new Group();
  // fuselage along +Z, nose at +Z, sunk a little into the ground
  const body = new Mesh(new CapsuleGeometry(1.5, 7, 6, 14), hull);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 1.1, 0);
  g.add(body);
  const stripe = new Mesh(new CylinderGeometry(1.53, 1.53, 1.2, 14, 1, true), accent);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, 1.1, -1.5);
  g.add(stripe);
  const canopy = new Mesh(new SphereGeometry(1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), glass);
  canopy.position.set(0, 2.2, 2.6);
  canopy.scale.set(1, 0.7, 1.6);
  g.add(canopy);
  // one wing whole, the other broken off and lying beside the ship
  const wingL = new Mesh(new BoxGeometry(5.5, 0.25, 2.6), hull);
  wingL.position.set(-3.6, 0.9, -1.2);
  wingL.rotation.z = -0.08;
  g.add(wingL);
  const wingR = new Mesh(new BoxGeometry(3.4, 0.25, 2.4), hull);
  wingR.position.set(6.2, 0.15, 3.5);
  wingR.rotation.set(0.25, 0.7, 0.35);
  g.add(wingR);
  const stub = new Mesh(new BoxGeometry(1.4, 0.3, 2.2), dark);
  stub.position.set(2.0, 1.0, -1.2);
  g.add(stub);
  // engines at the back, one torn open
  for (const x of [-1.3, 1.3]) {
    const eng = new Mesh(new CylinderGeometry(0.7, 0.85, 2.6, 12), x < 0 ? hull : dark);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(x, 1.4, -4.4);
    g.add(eng);
  }
  // debris
  const r = rng(7);
  for (let i = 0; i < 9; i++) {
    const piece = new Mesh(new BoxGeometry(0.3 + r() * 0.9, 0.1 + r() * 0.3, 0.3 + r() * 0.9), r() < 0.5 ? hull : dark);
    piece.position.set((r() - 0.5) * 14, 0.1, -6 - r() * 12);
    piece.rotation.set(r() * 3, r() * 3, r() * 3);
    g.add(piece);
  }
  return { obj: g, spheres: [[0, 1.3, 3.2, 1.9], [0, 1.3, 0, 1.9], [0, 1.3, -3.4, 1.9], [-3.6, 0.9, -1.2, 1.4], [6.2, 0.3, 3.5, 1.3]] };
}

function stele(): Group {
  const g = new Group();
  const stone = toon({ color: 0x4f5570 });
  const glow = new MeshBasicMaterial({ color: 0x8ff0ff });
  const slab = new Mesh(new BoxGeometry(1.3, 7.5, 0.7), stone);
  slab.position.y = 3.4;
  g.add(slab);
  for (const y of [5.2, 6.1, 6.7]) {
    const band = new Mesh(new BoxGeometry(1.34, 0.12, 0.74), glow);
    band.position.y = y;
    g.add(band);
  }
  const foot = new Mesh(new CylinderGeometry(1.4, 1.8, 0.6, 7), stone);
  foot.position.y = 0.1;
  g.add(foot);
  return g;
}

export function buildProps(p: PlanetData, ground: Ground, sites: SiteData[]): Props {
  const group = new Group();
  const colliders: Collider[] = [];
  const k = p.radius / p.refRadius;

  for (const site of sites.filter((s) => s.body === p.id)) {
    const at = placeAt(p, ground, new Vector3(site.dir.x, site.dir.y, site.dir.z));
    if (site.kind === 'start') {
      const w = wreck();
      w.obj.position.copy(at.pos);
      // nose down a little, as after a hard landing
      orient(w.obj, at.up, 0.6, 0.07, -0.05);
      w.obj.updateMatrixWorld(true);
      // convex parts do not need their own shadow on themselves; it only made dark blotches on the hull
      w.obj.traverse((o) => {
        if (o instanceof Mesh) o.userData.noReceive = true;
      });
      group.add(w.obj);
      for (const [x, y, z, r] of w.spheres) colliders.push({ center: new Vector3(x, y, z).applyMatrix4(w.obj.matrixWorld), radius: r });
    } else if (site.kind === 'landmark') {
      const s = stele();
      s.position.copy(at.pos);
      orient(s, at.up, 0.4, 0.04, 0.03);
      group.add(s);
      colliders.push({ center: at.pos.clone().addScaledVector(at.up, 1.2), radius: 1.0 });
    }
  }

  // rocks around the start: deterministic, on land, not on the flattened crash site
  const start = sites.find((s) => s.body === p.id && s.kind === 'start');
  if (start) {
    const centre = placeAt(p, ground, new Vector3(start.dir.x, start.dir.y, start.dir.z));
    const r = rng(p.seed + 11);
    const geo = new DodecahedronGeometry(1, 0);
    const rocks = new InstancedMesh(geo, toon({ color: 0x9a9184 }), 600);
    const m = new Matrix4(), q = new Quaternion(), s = new Vector3(), pos = new Vector3();
    let count = 0;
    const reach = 700 * Math.min(1, k * 2);
    for (let i = 0; i < 2000 && count < rocks.count; i++) {
      // denser near the crash site, thinning out with distance
      const dist = r() * reach, ang = r() * Math.PI * 2;
      const dir = offset(p, start, Math.cos(ang) * dist, Math.sin(ang) * dist);
      if (dist < start.flatRadius + 8) continue;
      const h = ground.height(dir);
      if (p.seaLevel !== null && h < p.seaLevel + 0.5) continue;
      const big = r() < 0.08;
      const size = big ? 2.5 + r() * 2.5 : 0.35 + r() * r() * 1.8;
      pos.copy(dir).multiplyScalar(p.radius + h - size * 0.3);
      q.setFromUnitVectors(Y, dir).multiply(new Quaternion().setFromAxisAngle(Y, r() * 6.28));
      s.set(size * (0.8 + r() * 0.5), size * (0.5 + r() * 0.4), size * (0.8 + r() * 0.5));
      // instance matrices are float32: keep them relative to the crash site, not to the planet centre
      m.compose(pos.clone().sub(centre.pos), q, s);
      rocks.setMatrixAt(count++, m);
      if (size > 0.7) colliders.push({ center: pos.clone(), radius: size * 0.8 });
    }
    rocks.count = count;
    rocks.position.copy(centre.pos);
    rocks.castShadow = true;
    rocks.receiveShadow = true;
    rocks.computeBoundingSphere();
    group.add(rocks);
  }

  group.traverse((o) => {
    if (o instanceof Mesh) {
      o.castShadow = true;
      o.receiveShadow = !o.userData.noReceive;
    }
  });
  return { group, colliders };
}

export function disposeProps(props: Props) {
  props.group.traverse((o) => {
    if (o instanceof Mesh) o.geometry.dispose();
  });
}
