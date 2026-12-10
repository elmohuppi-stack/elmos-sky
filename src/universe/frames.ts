// Reference frames (TECHNICAL_ARCHITECTURE, 2.2): near a body the game computes in that body's frame, its
// centre at the origin, so walking, flying and landing need no special cases and the numbers stay small.
// Far from every moon it is the home planet's frame. Changing frame converts position and velocity, so
// nothing jumps: the ship keeps where it is and how fast it moves, only the numbers change. It happens
// far from the ground (several radii of the moon), where the change of "up" does not show much.
// The frames only move, they do not turn (Pip's slow turn and the pull of its circle are left out: arcade).
import type { Vector3 } from 'three';

/** a moon's frame is entered within this many of its radii, and left again beyond LEAVE times that */
export const REACH = 8;
export const LEAVE = 1.15;

/** where a frame's origin is and how it moves, both in the home planet's frame */
export interface FrameState {
  pos: Vector3;
  vel: Vector3;
}

/** converts a position and velocity from one frame into another (both changed in place) */
export function rebase(pos: Vector3, vel: Vector3 | null, from: FrameState, to: FrameState) {
  pos.add(from.pos).sub(to.pos);
  vel?.add(from.vel).sub(to.vel);
}

/**
 * which frame a point belongs in: current is the frame now ('home' or a moon's id), at the point in the
 * home planet's frame, moons their centres and radii there. Inside a moon's reach its frame, else home.
 */
export function pickFrame(current: string, at: Vector3, moons: { id: string; pos: Vector3; radius: number }[]): string {
  for (const m of moons) {
    const d = at.distanceTo(m.pos), reach = m.radius * REACH;
    if (m.id === current ? d < reach * LEAVE : d < reach) return m.id;
  }
  return 'home';
}
