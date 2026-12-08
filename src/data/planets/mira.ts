import type { PlanetData } from '../types';

/** Mira, the terrestrial home planet where the player crash-lands (GDD, section 2) */
export const MIRA: PlanetData = {
  id: 'mira',
  name: 'Mira',
  seed: 4127,
  radius: 5000,
  refRadius: 5000,
  g: 9,
  seaLevel: 0,
  terrain: {
    landBias: 0.12,
    continent: 240,
    chainBase: 120,
    peaks: 260,
    hills: 14,
    detail: 1.0,
    terraceStep: 14,
    terraces: 0.85,
    ribs: 16,
    gully: 7,
  },
  palette: {
    seaFloor: 0x3d7f86,
    beach: 0xe6d4a0,
    grass: 0x8fcf63,
    meadow: 0x4f9a4c,
    rock: 0x8c8378,
    dirt: 0x9b7b55,
    dryGrass: 0xc4c26a,
    snow: 0xf3f6fa,
    snowLine: 520,
  },
  sky: {
    horizon: 0xb9dcf5,
    zenith: 0x5c9de0,
    fogNear: 600,
    fogFar: 6500,
    sea: 0x3f8fb8,
    // the highest peaks reach about 500 m; the sky turns dark between 1.2 and 7 km
    fadeStart: 1200,
    top: 7000,
  },
};
