// Game content as data: bodies and hand-placed sites. No code paths depend on a particular planet.
import type { Dir } from '../gen/vec';

/** shape of the ground, lengths in metres at the reference radius (they scale with the planet) */
export interface TerrainParams {
  /** shifts the continents up (more land) or down (more sea), about -0.5..0.5 */
  landBias: number;
  /** height of the continents over the sea floor */
  continent: number;
  /** base of the mountain chains */
  chainBase: number;
  /** height of the peaks on the chains */
  peaks: number;
  /** rolling hills on land */
  hills: number;
  /** small bumps for walking, in real metres (do not scale) */
  detail: number;
  /** height of the steps on terraced land, and how strongly the land is terraced (0..1) */
  terraceStep: number;
  terraces: number;
  /** height of the rocky ribs */
  ribs: number;
  /** depth of the dry gullies */
  gully: number;
}

export interface Palette {
  seaFloor: number;
  beach: number;
  grass: number;
  meadow: number;
  rock: number;
  dirt: number;
  dryGrass: number;
  snow: number;
  /** height over the sea where the snow starts, metres at the reference radius */
  snowLine: number;
}

export interface Sky {
  /** background and fog seen from the ground */
  horizon: number;
  zenith: number;
  fogNear: number;
  fogFar: number;
  sea: number;
}

export interface PlanetData {
  id: string;
  name: string;
  seed: number;
  /** base radius, metres */
  radius: number;
  /** the radius the terrain lengths were made for */
  refRadius: number;
  /** surface gravity, m/s² */
  g: number;
  /** sea surface over the base radius, metres, or null without sea */
  seaLevel: number | null;
  terrain: TerrainParams;
  palette: Palette;
  sky: Sky;
}

export type SiteKind = 'start' | 'landmark';

/**
 * a hand-placed site. Its position is a unit direction, not latitude and longitude: converting needs
 * sin and cos, whose last bit may differ between browsers. Latitude and longitude are only for display.
 */
export interface SiteData {
  id: string;
  name: string;
  body: string;
  kind: SiteKind;
  dir: Dir;
  /** ground is flat within this distance, metres */
  flatRadius: number;
  /** and blends back into the natural terrain over this distance, metres */
  blend: number;
}
