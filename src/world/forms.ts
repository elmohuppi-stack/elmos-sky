// The plants and stones of the planets of their own (ROADMAP, Zwischenschritt): a barrel cactus and slabs of red rock
// on Dorn, basalt columns and glowing stumps on Esse, ice blocks and frost spikes on Glas. Plain shapes like
// plants.ts, one colour per part. scatter.ts uses them in place of Mira's; a planet's `scenery` (data/types.ts)
// picks the set. The glowing parts are a separate geometry, as on Mira.
import { BufferGeometry, CylinderGeometry, ConeGeometry, DodecahedronGeometry, OctahedronGeometry, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Scenery } from '../data/types';
import { paint } from './plants';

export interface Forms {
  /** the stones */
  rock: BufferGeometry;
  /** the plant in place of the bushes, when the planet has bushes */
  bush?: BufferGeometry;
  /** the glowing plant in place of Mira's: its body, and the parts that glow */
  glow?: { body: BufferGeometry; glow: BufferGeometry };
}

/** one geometry from parts; toNonIndexed makes indexed and polyhedron parts merge alike */
const all = (parts: BufferGeometry[]) => mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;

/** Dorn: a barrel cactus with ribs and one arm, and flat slabs of red rock */
function desert(rockColor: number): Forms {
  const parts: BufferGeometry[] = [
    paint(new CylinderGeometry(0.45, 0.5, 1.1, 8).translate(0, 0.55, 0), 0x6f8f5a),
    paint(new SphereGeometry(0.45, 8, 4).scale(1, 0.25, 1).translate(0, 1.1, 0), 0x8fa86a),
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(paint(new CylinderGeometry(0.06, 0.07, 1.0, 4).translate(Math.cos(a) * 0.47, 0.55, Math.sin(a) * 0.47), 0x4f6e44));
  }
  // the arm: out to the side, then up
  parts.push(paint(new CylinderGeometry(0.13, 0.15, 0.55, 6).translate(0, 0.28, 0).rotateZ(-1.0).translate(0.38, 0.4, 0), 0x6f8f5a));
  parts.push(paint(new CylinderGeometry(0.13, 0.14, 0.5, 6).translate(0.84, 0.95, 0), 0x6f8f5a));
  return {
    rock: paint(new DodecahedronGeometry(1, 0).scale(1.25, 0.5, 1.0), rockColor),
    bush: all(parts),
  };
}

/** Esse: a basalt column, six-sided and a little leaning; the glowing plant is a dark stump with a hot tip */
function volcano(rockColor: number): Forms {
  return {
    rock: paint(new CylinderGeometry(0.5, 0.56, 2.2, 6).translate(0, 0.9, 0).rotateZ(0.1), rockColor),
    glow: {
      body: paint(new ConeGeometry(0.55, 1.2, 6).translate(0, 0.6, 0), 0x3a2b26),
      glow: paint(new SphereGeometry(0.22, 8, 6).translate(0, 1.25, 0), 0xff7a3c),
    },
  };
}

/** Glas: an ice block, faceted and standing up; the glowing plant is a frost spike with a cold light at its tip */
function ice(rockColor: number): Forms {
  return {
    rock: paint(new OctahedronGeometry(1, 0).scale(0.9, 1.25, 0.8).translate(0, 0.6, 0), rockColor),
    glow: {
      body: all([
        paint(new ConeGeometry(0.25, 1.7, 5).translate(0, 0.85, 0), 0xd8f0ff),
        paint(new ConeGeometry(0.14, 0.9, 5).translate(0.2, 0.45, 0.1).rotateZ(-0.4), 0xb9e2f6),
      ]),
      glow: paint(new SphereGeometry(0.14, 6, 5).translate(0, 1.75, 0), 0x8fe6ff),
    },
  };
}

/** the shapes of a planet with a scenery; the rock colour is the planet's (life.rockColor) */
export function formsOf(scenery: Scenery, rockColor: number): Forms {
  if (scenery === 'wueste') return desert(rockColor);
  if (scenery === 'vulkan') return volcano(rockColor);
  return ice(rockColor);
}
