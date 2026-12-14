import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { pullBehindShells } from './views';
import type { Shell } from './walker';

// a dome of radius 5 on the origin, up +Y, the opening towards +Z (as the cave's)
const dome: Shell = { center: new Vector3(0, 0, 0), radius: 5, up: new Vector3(0, 1, 0), open: new Vector3(0, 0, 1), openCos: Math.cos(0.22) };

describe('pullBehindShells', () => {
  it('pulls the camera in front of the stone when the line runs into the wall', () => {
    const head = new Vector3(0, 1.65, 0);
    const cam = new Vector3(0, 1.65, -6);
    pullBehindShells(head, cam, [dome]);
    expect(cam.z).toBeGreaterThan(-4.6);
    expect(cam.z).toBeLessThan(-4.2);
  });

  it('leaves the camera alone when the line runs out through the opening', () => {
    const head = new Vector3(0, 1.65, 0);
    const cam = new Vector3(0, 1.65, 6);
    pullBehindShells(head, cam, [dome]);
    expect(cam.z).toBe(6);
  });

  it('leaves the camera alone inside the dome', () => {
    const head = new Vector3(0, 1.65, 0);
    const cam = new Vector3(1, 1.65, -2);
    pullBehindShells(head, cam, [dome]);
    expect(cam.distanceTo(new Vector3(1, 1.65, -2))).toBeLessThan(1e-9);
  });
});
