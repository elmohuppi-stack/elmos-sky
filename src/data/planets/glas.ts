import type { PlanetData } from '../types';

/**
 * Glas, the ice world (GDD, section 2): 4 km, white and pale blue, a frozen sea, jagged ridges, crystals that
 * answer to the scan pulse (phase 7). The sky is cold and pale. First version (0.1.23): ground and look. Since
 * 0.1.48 the cold (data/hazards.ts), the penguins, ice beetles and ice blooms; the resonance puzzle since 0.1.47.
 */
export const GLAS: PlanetData = {
  id: 'glas',
  name: 'Glas',
  seed: 8473,
  radius: 4000,
  refRadius: 4000,
  g: 6.5,
  type: 'Eis',
  footstep: 'snow',
  scenery: 'eis',
  seaLevel: 0,
  terrain: {
    landBias: -0.05,
    continent: 110,
    chainBase: 70,
    peaks: 230,
    hills: 14,
    detail: 0.9,
    terraceStep: 8,
    terraces: 0.2,
    ribs: 18,
    gully: 6,
  },
  palette: {
    seaFloor: 0x5f8db3,
    beach: 0xcfe6f2,
    grass: 0xe4f0f8,
    meadow: 0xc4dcec,
    rock: 0x6c86a6,
    dirt: 0x9db6cf,
    dryGrass: 0xd2e5f0,
    snow: 0xffffff,
    snowLine: 70,
  },
  sky: {
    horizon: 0xd4e8f3,
    zenith: 0x86b6da,
    fogNear: 60,
    fogFar: 3200,
    // the sea is ice: pale turquoise at the edge, blue below
    sea: 0x8fc8e6,
    water: { shallow: 0xc5f0f5, deep: 0x5aa2d0, foam: 0xffffff, clear: 12 },
    haze: { near: 30, far: 1800, low: 150, high: 1800, tint: 0xd8ecf7, amount: 0.35 },
    fadeStart: 500,
    top: 3200,
  },
  // ice boulders, a few crystals that glow, nothing green
  life: { trees: 0, forest: 0, bushes: 0, grass: 0, rocks: 1.5, glow: 0.45, palms: 0, scree: 0.5, rockColor: 0x9fb9d6 },
};
