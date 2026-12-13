import type { PlanetData } from '../types';

/** Mira, the terrestrial home planet where the player crash-lands (GDD, section 2) */
export const MIRA: PlanetData = {
  id: 'mira',
  name: 'Mira',
  seed: 4127,
  radius: 5000,
  refRadius: 5000,
  g: 9,
  type: 'Heimatplanet',
  seaLevel: 0,
  terrain: {
    // the sea floor: reefs near the surface, trenches in the deep (Phase 5b, generator version 4)
    seabed: { reef: 7, trench: 40, edge: 6 },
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
    // the highest peaks reach about 505 m: from 340 m up they wear snow caps (4 % of the land, Planetenwerkstatt)
    snowLine: 340,
  },
  sky: {
    horizon: 0xb9dcf5,
    zenith: 0x5c9de0,
    fogNear: 600,
    fogFar: 6500,
    // near the ground the distance fades into the blue of the sky (style mockup, look D): near things keep
    // their strong colours, hills a few hundred metres away turn pale; from 1.5 km up the fog above
    haze: { near: 18, far: 1100, low: 100, high: 1500, tint: 0xb4d8fa, amount: 0.3 },
    sea: 0x3f8fb8,
    // turquoise over the sand near the shore, deep blue from a few metres down, white foam on the beach
    water: { shallow: 0x52d1c0, deep: 0x1d5a92, foam: 0xf4fbff, clear: 9 },
    // the highest peaks reach about 500 m; the sky turns dark between 0.6 and 3.5 km, and space (the pulse
    // drive, the free flight) begins at 3.5 km (7 km until 0.1.22: it took too long to get out)
    fadeStart: 600,
    top: 3500,
    // a little thicker than Earth's air (1.6 times), squeezed to a scale height of 500 m: from space a thin
    // glowing edge, from the ground the sky turns black on the way up between 1 and 3 km; low sunlight crosses
    // it as over a planet twelve times larger, so evenings are golden even on a small planet
    air: { rayleigh: [0.072, 0.168, 0.384], haze: 0.02, ozone: 0.03, height: 500, sun: 16, exposure: 2, sunset: 12, groundHaze: 0.4, multi: 0.5 },
  },
};
