import type { PlanetData } from '../types';

/**
 * Esse, the volcano (GDD, section 2): 3 km, black ash and basalt with red-rusty slopes, lakes of lava instead
 * of a sea, tall steep ridges, lava channels. Nothing green grows there; a few stones and glowing crystals.
 * The sky is dark red with ash. First version (0.1.23): the eruptions every 15 minutes and the ash rain come
 * with phase 8.
 */
export const ESSE: PlanetData = {
  id: 'esse',
  name: 'Esse',
  seed: 7349,
  radius: 3000,
  refRadius: 3000,
  g: 6,
  type: 'Vulkan',
  footstep: 'rock',
  scenery: 'vulkan',
  seaLevel: 0,
  terrain: {
    landBias: 0.14,
    continent: 150,
    chainBase: 90,
    peaks: 280,
    hills: 12,
    detail: 1.1,
    terraceStep: 10,
    terraces: 0.35,
    ribs: 26,
    gully: 18,
  },
  palette: {
    // the ground under the lava is glowing rock
    seaFloor: 0x7a2a12,
    beach: 0x2a2220,
    grass: 0x4a3d38,
    meadow: 0x362b28,
    rock: 0x201b1a,
    dirt: 0x7a3b25,
    dryGrass: 0x5e473c,
    // sulphur yellow on the highest crests
    snow: 0xe2c552,
    snowLine: 330,
  },
  sky: {
    horizon: 0xa24a30,
    zenith: 0x341a18,
    fogNear: 30,
    fogFar: 1500,
    // the lava: a sphere shell like the sea, glowing orange, deep red where it is deep
    sea: 0xff5a1a,
    water: { shallow: 0xff9a30, deep: 0xc41e08, foam: 0xffe08a, clear: 6 },
    haze: { near: 15, far: 900, low: 120, high: 1500, tint: 0xb85a36, amount: 0.4 },
    fadeStart: 400,
    top: 2200,
  },
  life: { trees: 0, forest: 0, bushes: 0, grass: 0, rocks: 1.8, glow: 0.7, palms: 0, scree: 0.5, rockColor: 0x2d2624 },
};
