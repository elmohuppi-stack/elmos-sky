import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { MIRA_FINDS } from '../data/finds/mira';
import { MIRA } from '../data/planets/mira';
import { MIRA_SITES } from '../data/sites/mira';
import { makeGround } from '../gen/height';
import { SCAN } from '../systems/scanner';
import { Finds, VEIN_STEP, VEIN_STOP } from './finds';

const v3 = (d: { x: number; y: number; z: number }) => new Vector3(d.x, d.y, d.z).normalize();

/** compass bearing (deg, 0 north, 90 east) from one direction to another */
function bearing(from: Vector3, to: Vector3) {
  const east = new Vector3(0, 1, 0).cross(from).normalize();
  const north = from.clone().cross(east);
  const d = to.clone().sub(from);
  return ((Math.atan2(d.dot(east), d.dot(north)) * 180) / Math.PI + 360) % 360;
}

describe('finds on Mira', () => {
  for (const radius of [2500, MIRA.radius, 20000]) {
    const p = { ...MIRA, radius };
    const ground = makeGround(p, MIRA_SITES);
    const finds = new Finds(p, ground, MIRA_FINDS, MIRA_SITES);
    const survey = finds.targets.find((t) => t.find === 'vermessungspunkt-1')!;
    const stele = finds.targets.find((t) => t.find === 'stele-1')!;

    it(`every vein runs to the survey point, louder towards it (radius ${radius} m)`, () => {
      for (const id of ['ader-stele', 'ader-sued', 'ader-west']) {
        const vein = finds.targets.filter((t) => t.find === id);
        expect(vein.length).toBeGreaterThan(radius / 600);
        for (let i = 1; i < vein.length; i++) {
          expect(vein[i].pos.distanceTo(survey.pos)).toBeLessThan(vein[i - 1].pos.distanceTo(survey.pos));
          expect(vein[i].voice).toBeGreaterThan(vein[i - 1].voice);
        }
        expect(vein[vein.length - 1].pos.distanceTo(survey.pos)).toBeLessThan(VEIN_STOP + VEIN_STEP + 3);
      }
    });

    it(`a pulse at the stele reaches the vein beside it (radius ${radius} m)`, () => {
      const first = finds.targets.find((t) => t.find === 'ader-stele')!;
      expect(first.pos.distanceTo(stele.pos)).toBeLessThan(SCAN.range * 0.3);
    });

    it(`trees and rocks keep off the veins and the survey point (radius ${radius} m)`, () => {
      const vein = finds.targets.find((t) => t.find === 'ader-sued')!;
      expect(finds.blocks(vein.pos)).toBe(true);
      expect(finds.blocks(survey.pos)).toBe(true);
      const aside = vein.pos.clone().normalize().add(new Vector3(0, 40 / radius, 0)).normalize();
      expect(finds.blocks(aside)).toBe(false);
    });
  }

  it('the survey point lies south-west of the stele, where the question sends one', () => {
    const steleDir = v3(MIRA_FINDS.find((f) => f.id === 'stele-1')!.dir);
    const surveyDir = v3(MIRA_FINDS.find((f) => f.id === 'vermessungspunkt-1')!.dir);
    const b = bearing(steleDir, surveyDir);
    expect(b).toBeGreaterThan(190);
    expect(b).toBeLessThan(260);
  });
});
