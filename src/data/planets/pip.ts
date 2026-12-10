import type { PlanetData } from '../types';

/**
 * Pip, Mira's mini moon (GDD, section 2): 300 m, no air, low gravity. Grey, gently rolling ground (three quarters flatter than 20°, so landing works as on Mira) from the same
 * height function as Mira, without sea, mountain chains or terraces. Craters come with its own look later.
 * Its circle round Mira is in data/system.ts.
 */
export const PIP: PlanetData = {
  id: 'pip',
  name: 'Pip',
  seed: 5303,
  radius: 300,
  refRadius: 300,
  g: 1.6,
  seaLevel: null,
  airless: true,
  terrain: {
    landBias: 1,
    continent: 6,
    chainBase: 0,
    peaks: 0,
    hills: 5,
    detail: 0.6,
    terraceStep: 5,
    terraces: 0,
    ribs: 0,
    gully: 0,
  },
  palette: {
    seaFloor: 0x77726a,
    beach: 0xb5ada0,
    grass: 0xbdb6a8,
    meadow: 0xa69f92,
    rock: 0x8a847a,
    dirt: 0x9c9284,
    dryGrass: 0xc9c1b2,
    snow: 0xe8e4dc,
    snowLine: 100000,
  },
  // no air: these only fill the type; the sky is Mira's
  sky: { horizon: 0x000000, zenith: 0x000000, fogNear: 1e7, fogFar: 2e7, sea: 0x000000, fadeStart: 0, top: 1 },
};
