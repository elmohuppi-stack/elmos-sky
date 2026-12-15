// Game content as data: bodies and hand-placed sites. No code paths depend on a particular planet.
import type { Dir } from '../gen/vec';
import type { ResourceId } from './resources';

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
  /** bowl craters with a raised rim, for airless bodies; none when left out */
  craters?: Craters;
  /** the sea floor (Phase 5b): reefs that rise towards the surface, and trenches in the deep; none when left out */
  seabed?: Seabed;
}

export interface Craters {
  /** one layer of craters per entry: the largest radius in it, metres (at refRadius) */
  sizes: number[];
  /** for each layer, the share of places that get a crater, 0..1 */
  share: number[];
  /** depth over radius */
  depth: number;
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
  /** the water (render/water.ts): ground under it turns shallow, then deep, fully so at clear metres of
   *  depth; foam runs up and down the beach. Plain sea surface when left out */
  water?: { shallow: number; deep: number; foam: number; clear: number };
  /** haze over the distance near the ground (the look, render/look.ts): there the fog runs from near to far
   *  metres instead of fogNear to fogFar, its colour drawn towards tint by amount. Between low and high
   *  metres over the ground it opens to the fog above; none when left out */
  haze?: { near: number; far: number; low: number; high: number; tint: number; amount: number };
  /** the atmosphere thins from fadeStart up to top (metres over the sea at the reference radius); above
   *  it the sky is black with stars, and the haze of the fog is gone */
  fadeStart: number;
  top: number;
  /** the air for the light scattered in it (render/scatter.ts); none for airless bodies */
  air?: {
    /** optical depth straight up from the ground, red, green, blue: how blue the sky is and how red low sun */
    rayleigh: [number, number, number];
    /** the same for haze, which glows round the sun */
    haze: number;
    /** absorption by ozone, optical depth straight up for green: keeps the sky blue away from a low sun */
    ozone: number;
    /** scale height, metres at the reference radius: the air thins by e every this many metres */
    height: number;
    /** brightness of the sun in the model, and how bright the result is shown */
    sun: number;
    exposure: number;
    /** low sunlight crosses the air as over a planet this many times larger: red evenings on a small planet */
    sunset: number;
    /** how much of the haze shows over the ground from outside (0..1): the toon ground is not as bright as real sunlit ground */
    groundHaze: number;
    /** light scattered more than once, as a share of the sun: keeps the sky away from a low sun blue instead of brown */
    multi: number;
  };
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
  /** no air and no plants (Pip): no fog on its ground, so it shows in the day sky like a moon, and nothing scattered */
  airless?: boolean;
  terrain: TerrainParams;
  palette: Palette;
  sky: Sky;
  /** how much of what grows there (world/scatter.ts), as a share of Mira's: all 1 when left out */
  life?: Life;
  /** what it is, for the map: 'Heimatplanet', 'Mond', 'Wüste' */
  type?: string;
  /** the sound of steps on it (audio/steps.ts), where it does not depend on the biome (everything but Mira) */
  footstep?: 'grass' | 'sand' | 'rock' | 'snow' | 'suit';
  /** its own plants, stones and soundscape (world/forms.ts, audio/ambience.ts): desert, volcano or ice; Mira's when left out */
  scenery?: Scenery;
}

/** the look and sound of a planet of its own (Dorn, Esse, Glas) */
export type Scenery = 'wueste' | 'vulkan' | 'eis';

/** shares of Mira's density per kind of plant and stone, 0..; and the colour of the stones */
export interface Life {
  trees?: number;
  forest?: number;
  bushes?: number;
  grass?: number;
  rocks?: number;
  glow?: number;
  palms?: number;
  /** stones on slopes: share of the steep places that carry one (Mira 0.35) */
  scree?: number;
  rockColor?: number;
}

/** start: the crash site, the anchor of a body's frame (props, finds, deposits are placed from it).
 * spawn: a place the start screen lists as a start or a call-for-help place, flattened like the others.
 * landmark: a place to look at only. */
export type SiteKind = 'start' | 'spawn' | 'landmark';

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

/** the kinds of things the scanner tells apart (GDD, section 4) */
export type ScanCategory = 'mineral' | 'pflanze' | 'tier' | 'struktur' | 'signal';

/** a codex entry: what one learns about a kind of thing by analysing it up close (GDD, section 4) */
export interface CodexEntryData {
  id: string;
  name: string;
  category: ScanCategory;
  /** what the analysis says */
  text: string;
  /** what a good photo adds (rating 2, systems/photo.ts) */
  photoText?: string;
}

/**
 * a conclusion the codex draws once all the entries it needs are known. It may raise an open question, which
 * always names a place where one gets on (VISION, design rule 1), and it may answer earlier questions.
 */
export interface InsightData {
  id: string;
  title: string;
  /** codex entry ids */
  needs: string[];
  text: string;
  question?: { text: string; place: string };
  /** insights whose questions this one answers */
  answers?: string[];
  /** a guess (Plan 3.1): drawn only once the player has paired the two entries it needs, never by itself */
  guess?: boolean;
  /** insights that must be drawn first; the find that confirms a guess comes after it */
  after?: string[];
}

/** how a find looks and sounds: a Cartographers' stele, a crystal vein, a survey point */
export type FindShape = 'stele' | 'vein' | 'marker' | 'arch' | 'reef' | 'wreck';

/** a thing in the world the scanner reacts to; it stands for a codex entry */
export interface FindData {
  id: string;
  body: string;
  /** the codex entry it stands for */
  entry: string;
  shape: FindShape;
  /** where it is; a vein runs from here towards the find named in toward */
  dir: Dir;
  toward?: string;
  /** a vein starts this many metres along its way from dir (one that grows out of another find) */
  skip?: number;
  /** a signal source (Phase 6, systems/signal.ts): the frequency its receiver tunes to, 0..100 */
  freq?: number;
  /** hidden until the signal receiver has locked it: it is no target and stands out of sight until then */
  hidden?: boolean;
  /** a research milestone that must stand first (a puzzle solved): the find shows, or the receiver hears it, from then on */
  needs?: string;
}

/** how a ship flies: arcade values, tuned while playing (debug panel); speeds m/s, accelerations m/s² */
export interface ShipSpec {
  id: string;
  name: string;
  /** top speed in the atmosphere at full throttle, and the factor while boosting */
  maxSpeed: number;
  boost: number;
  /** below this wanted speed the ship hovers and holds its height, above it flies */
  hoverMax: number;
  /** throttle change per second while W or S is held (0..1) */
  throttleRate: number;
  /** hovering: how fast it reaches the wanted velocity */
  hoverAccel: number;
  /** flying: how fast the speed changes, and how fast the flight path follows the nose (1/s) */
  flightAccel: number;
  grip: number;
  /** how fast the nose turns towards the mouse, rad/s */
  turnRate: number;
  /** up and down (Space, C) and sideways (A, D) */
  liftSpeed: number;
  strafeSpeed: number;
  /** bank in turns: rad of bank per rad/s of turning, at most maxBank; manual roll in rad/s */
  bankPerTurn: number;
  maxBank: number;
  rollRate: number;
  /** landing: sinks this fast; allowed below this height over the ground and this speed */
  landSpeed: number;
  landMaxHeight: number;
  landMaxSpeed: number;
  /** steepest ground the ship lands on, degrees (the slope of the plane through the four feet), and the most
   * a foot may stand off that plane (the ground twisted under the ship), m */
  landMaxSlope: number;
  landMaxTwist: number;
  /** hitting the ground or an obstacle faster than this (m/s, into the surface) destroys the ship */
  crashSpeed: number;
  /** landing automatic (L): top speed over the ground, fastest sinking, least height on the way, m/s and m */
  autoSpeed: number;
  autoSink: number;
  autoClearance: number;
  /** share of the speed into the ground that bounces back below crashSpeed */
  bounce: number;
  /** space (GDD, section 7): top speed (m/s), how fast the speed changes and the flight path follows the nose */
  spaceMax: number;
  spaceAccel: number;
  spaceGrip: number;
  /** over an airless body space begins this high over the ground (m); over Mira where its air ends */
  spaceClear: number;
  /** pulse drive: top speed and acceleration (m/s, m/s²) */
  pulseMax: number;
  pulseAccel: number;
}

/** a body of the home system seen from the home planet: on a circle round the sun or round the home planet */
export interface SkyBody {
  id: string;
  name: string;
  /** metres */
  radius: number;
  /** 'sun', or the id of the planet it circles */
  parent: string;
  /** radius of the circle, metres; time for one round, seconds of game time; where it is at time 0, rad */
  orbit: number;
  period: number;
  phase: number;
  /** tilt of its circle against the home planet's, rad */
  tilt: number;
  /** colour of the lit side, and of a thin atmosphere rim (null: none) */
  color: number;
  atmosphere: number | null;
}

/** the home system as data (GDD, section 2): the sun and the bodies one sees from the home planet */
export interface SystemData {
  /** the planet the player is on */
  home: string;
  sun: { radius: number; distance: number; color: number };
  /** the home planet's day (universe/day.ts): seconds of game time per hour by day and by night (nights
   *  pass faster), and the latitude of the crash site in degrees, which sets the axis the sky turns round
   *  (the afternoon light at the start lies on the sun's path) */
  day: { dayHour: number; nightHour: number; latitude: number };
  bodies: SkyBody[];
}

/** a deposit of a resource in the ground (src/data/deposits/): where, in metres from the start site */
export interface DepositData {
  id: string;
  body: string;
  resource: ResourceId;
  /** metres east and north of the start site, in the plane of its ground */
  east: number;
  north: number;
  /** an insight that must be drawn first: until then the deposit is not there to the player (Plan 5.11) */
  after?: string;
}

/** a plant that reacts (Phase 5): what it does is set by its kind (src/world/reactive.ts) */
export interface ReactivePlantData {
  id: string;
  body: string;
  kind: 'sporenpilz' | 'sprungpflanze' | 'signalpflanze' | 'wuestenblume' | 'frostblume';
  /** metres east and north of the start site */
  east: number;
  north: number;
}

/** the cave of a body (Phase 5, Höhlen-Test): a dome on the ground, its opening facing the start site */
export interface CaveData {
  id: string;
  body: string;
  /** metres east and north of the start site */
  east: number;
  north: number;
  /** radius of the room, m */
  room: number;
  /** how far the machine stands behind the centre, m */
  machine: number;
}

/** an animal of the slice (Phase 5, GDD 9): its kind sets its behaviour (src/world/creatures.ts) */
export interface CreatureData {
  id: string;
  body: string;
  kind: 'besucher' | 'dieb' | 'krebs' | 'schnecke' | 'echse' | 'skarabaeus' | 'pinguin' | 'eiskaefer' | 'robbe' | 'eisrabe' | 'begleiter';
  /** a variant of the kind on another body (Plan 5.2, GDD 9): the same animal, changed by the network. Glas: glass */
  variant?: 'glas';
  /** metres east and north of the start site */
  east: number;
  north: number;
}

export interface Seabed {
  /** how far reefs rise from the floor towards the surface, m (they never break the surface) */
  reef: number;
  /** how deep the trenches cut into the floor in the deep, m */
  trench: number;
  /** how far the floor drops at the shelf's edge, m (about 14 m deep); none when left out */
  edge?: number;
}
