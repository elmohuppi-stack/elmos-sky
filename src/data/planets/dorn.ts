import type { PlanetData } from '../types';

/**
 * Dorn, the desert (GDD, section 2): 4 km, dry and hot, no sea. Broad dunes, stepped mesas of red rock, deep dry
 * gullies and rock ribs; sand in all shades from pale to orange. Many stones, no plants yet. Its
 * sky is dusty orange. First version (0.1.23): the day's heat and the sandstorms come with phase 6.
 */
export const DORN: PlanetData = {
  id: 'dorn',
  name: 'Dorn',
  seed: 6211,
  radius: 4000,
  refRadius: 4000,
  g: 7.5,
  type: 'Wüste',
  footstep: 'sand',
  scenery: 'wueste',
  seaLevel: null,
  terrain: {
    landBias: 1,
    continent: 70,
    chainBase: 50,
    peaks: 150,
    hills: 22,
    detail: 1.3,
    terraceStep: 18,
    terraces: 1,
    ribs: 22,
    gully: 14,
  },
  palette: {
    seaFloor: 0xb08a55,
    beach: 0xe0bd80,
    grass: 0xe3b672,
    meadow: 0xcf9650,
    rock: 0x9a4f35,
    dirt: 0xb86a3f,
    dryGrass: 0xedc98a,
    snow: 0xf0e2c2,
    // no snow: the pale cap is a salt crust on the highest mesas, which hardly shows
    snowLine: 100000,
  },
  sky: {
    horizon: 0xf2c590,
    zenith: 0xd8995c,
    fogNear: 40,
    fogFar: 2400,
    sea: 0x000000,
    // the dust hangs over the distance: sand-coloured hills turn pale a few hundred metres off
    haze: { near: 20, far: 1500, low: 150, high: 1800, tint: 0xf0c48a, amount: 0.35 },
    fadeStart: 500,
    top: 3000,
  },
  // barrel cacti (the desert's own plant, world/forms.ts) and slabs of red rock; no grass, no trees
  life: { trees: 0, forest: 0, bushes: 0.5, grass: 0, rocks: 2.6, glow: 0, palms: 0, scree: 0.55, rockColor: 0xa8603f },
};
