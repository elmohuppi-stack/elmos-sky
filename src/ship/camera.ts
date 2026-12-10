// Camera in the ship, switched with V: third person behind and above the ship, following with a soft lag
// (hovering and landed it looks where the mouse aims, so the mouse swings it round the ship; flying it
// trails the nose and leans a little with the bank; in space, without a horizon, it rolls with the ship
// entirely), or the cockpit, which turns and rolls with the ship.
// After Oliversum's chase camera (src/view/camera.ts), without its other modes. Never below the ground.
import { Matrix4, Quaternion, Vector3 } from 'three';
import type { WalkWorld } from '../player/walker';
import { CENTRE_Y, COCKPIT, shipPoint, surfaceR, type Ship } from './flight';

export type ShipView = 'chase' | 'cockpit';
export const SHIP_VIEW_LABEL: Record<ShipView, string> = { chase: 'Verfolgerkamera', cockpit: 'Cockpit' };

const up = new Vector3(), centre = new Vector3(), dir = new Vector3(), want = new Vector3(), target = new Vector3();
const camUp = new Vector3(), sUp = new Vector3(), d = new Vector3(), m = new Matrix4();

export class ShipCamera {
  view: ShipView = 'chase';
  /** distance behind the ship, m */
  dist = 24;
  /** the camera relative to the ship's centre, smoothed */
  private off = new Vector3();
  private fresh = true;

  toggle() {
    this.view = this.view === 'chase' ? 'cockpit' : 'chase';
  }

  /** starts without lag, e.g. after getting in */
  reset() {
    this.fresh = true;
  }

  zoom(delta: number) {
    this.dist = Math.min(80, Math.max(10, this.dist * (1 + delta * 0.0015)));
  }

  place(s: Ship, world: WalkWorld, dt: number, pos: Vector3, quat: Quaternion) {
    up.copy(s.pos).normalize();
    sUp.set(0, 1, 0).applyQuaternion(s.q);
    const space = s.mode === 'space';
    const flying = s.mode === 'flight' || space;
    // where the camera looks: the aim when hovering or landed, the nose in flight
    if (flying) dir.set(0, 0, 1).applyQuaternion(s.q);
    else dir.copy(s.aim).multiplyScalar(Math.cos(s.aimPitch)).addScaledVector(up, Math.sin(s.aimPitch));

    if (this.view === 'cockpit') {
      shipPoint(s, COCKPIT.x, COCKPIT.y, COCKPIT.z, pos);
      target.copy(pos).add(dir);
      m.lookAt(pos, target, flying ? sUp : up);
      quat.setFromRotationMatrix(m);
      this.fresh = true;
      return;
    }

    shipPoint(s, 0, CENTRE_Y, 0, centre);
    if (space) {
      // no horizon: behind the nose and above the ship's own back, turning with it
      want.copy(dir).multiplyScalar(-this.dist).addScaledVector(sUp, this.dist * 0.22);
      this.off.lerp(want, this.fresh ? 1 : 1 - Math.exp(-4 * dt));
      this.fresh = false;
      pos.copy(centre).add(this.off);
      target.copy(centre).addScaledVector(dir, 12).addScaledVector(sUp, 1.5);
      m.lookAt(pos, target, sUp);
      quat.setFromRotationMatrix(m);
      return;
    }
    if (flying) {
      want.copy(dir).multiplyScalar(-this.dist).addScaledVector(up, this.dist * 0.22);
    } else {
      // looking up lowers the camera, looking down raises it
      const e = Math.min(1.3, Math.max(-0.25, 0.3 - s.aimPitch));
      want.copy(s.aim).multiplyScalar(-Math.cos(e) * this.dist).addScaledVector(up, Math.sin(e) * this.dist);
    }
    if (this.fresh) this.off.copy(want);
    else this.off.lerp(want, 1 - Math.exp(-(flying ? 3 : 5) * dt));
    this.fresh = false;
    pos.copy(centre).add(this.off);
    // keep it over the ground and the sea
    d.copy(pos).normalize();
    const floor = surfaceR(world, d) + 1.5;
    if (pos.length() < floor) pos.copy(d).multiplyScalar(floor);
    target.copy(centre).addScaledVector(dir, flying ? 12 : 4).addScaledVector(up, 1.5);
    camUp.copy(up);
    if (flying) camUp.lerp(sUp, 0.35).normalize();
    m.lookAt(pos, target, camUp);
    quat.setFromRotationMatrix(m);
  }
}
