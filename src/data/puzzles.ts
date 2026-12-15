// The two puzzles of Phase 6 (GDD, section 10): data only. Logic in systems/puzzles.ts; the look in world/puzzles.ts.
// Each gives a signal source for the receiver (data/finds): the observatory names Dorn's frequency, the shadow
// ruin shows the place where a second fragment lies.

/** Das Observatorium (Pip): a sight in the middle of four stone pillars. Looking at Dorn above Pip's horizon from there solves it. */
export const OBSERVATORY = {
  id: 'observatorium',
  body: 'pip',
  /** the middle of the installation: 14 m east of the Tiefland start, on its flattened ground (the ship stands at the start) */
  dir: { x: -0.80649955, y: -0.19842033, z: -0.55694510 },
  /** the body the sight must face, above the horizon */
  target: 'dorn',
  /** how far off the sight may be, cosine (cos 4° is about 0.9976) */
  cone: 0.9976,
  /** metres from the sight the walker must stand: the installation is small */
  reach: 9,
  /** the frequency the observatory names for Dorn's signal (0..100) */
  freq: 62,
  /** the research milestone it leaves behind (research.ts) */
  milestone: 'observatorium',
};

/** Die wandernden Schatten (Dorn): a standing stone casts its shadow on a sign on the ground only at one time of the day */
export const RUIN = {
  id: 'schattenruine',
  body: 'dorn',
  /** the foot of the standing stone */
  dir: { x: 0.58133348, y: 0.76233217, z: -0.28443110 },
  /** the stone: its height and radius, metres. Its shadow reaches the sign in one window of the day (about 70 s of each ~22 min), found by a scan of the sun's path */
  height: 14,
  radius: 1.2,
  /** where the sign lies, relative to the stone: metres away, and the bearing (rad) from the ruin's first tangent */
  signMetres: 10,
  signBearing: (120 * Math.PI) / 180,
  /** the sign's place on the ground (unit direction, from signMetres and signBearing) */
  sign: { x: 0.57957003, y: 0.76394596, z: -0.28369905 },
  /** the reach from the sign at which the walker reads it, metres */
  reach: 6,
  /** the research milestone it leaves behind */
  milestone: 'schatten',
};

/**
 * Das Resonanzfeld (Glas, Phase 6, Abschluss): vier Kristalle auf einem Ring, in Metern vom Tiefland-Startort. Ein
 * Scan-Puls nahe genug bei einem Kristall lässt ihn klingen; in der richtigen Reihe klingen alle vier, und das Feld
 * antwortet. Die Reihe ist nicht im Kreis: Ost, Nord, West, Süd sind die Zahlen 0 bis 3 der Kristalle.
 */
export const RESONANZ = {
  id: 'resonanzfeld',
  body: 'glas',
  /** the ring's centre, metres east and north of the start site (the codex names it as the place of the device) */
  centre: { east: 0, north: 9 },
  /** the four crystals, metres east and north of the start site; their numbers are the list's order (0 to 3) */
  kristalle: [
    { east: 6, north: 9 },
    { east: 0, north: 15 },
    { east: -6, north: 9 },
    { east: 0, north: 3 },
  ],
  /** the order in which they must ring (the crystals' numbers) */
  reihe: [2, 0, 3, 1],
  /** how close the pulse must start to a crystal to ring it, m */
  reach: 4,
  /** seconds the next crystal of the order may take before the order starts again */
  window: 25,
  /** a pulse within this many metres of the field (and not at a crystal) lets it echo the order, one crystal each `echo` seconds (Plan 4.9) */
  echoReach: 20,
  echo: 0.7,
  /** the research milestone it leaves behind: the Glas fragment is heard after it */
  milestone: 'resonanz',
  /** the Brummel hint after the first wrong ring, once */
  hinweis: 'Brummel: Die Kristalle klingen nach, wenn man sie anregt, und der Ton läuft weiter. Die Reihe folgt keinem Kreis. Versuchen Sie es mit einem Sprung.',
  /** the message when the field answers */
  geloest: 'Das Feld antwortet: Alle vier Kristalle klingen zusammen, und im Eis am Fuß des Rings liegt ein Bruchstück.',
};
