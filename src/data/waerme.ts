/**
 * the warm vents of Glas (Plan 4.4 and 4.6): a chain of places where the ground breathes warm air. Standing within
 * `reach` of one keeps the cold off, as a shelter does, and so the walker can cross the cold without the Heizsystem.
 * They are seen and count only once the codex has drawn `gate` (Verstehen allein: the device on Glas is known).
 * Places in metres east and north of the Glas start site (Tiefland).
 */
export const GLAS_WAERME = {
  body: 'glas',
  gate: 'geraet-auf-glas',
  /** metres from a vent within which the walker is warm */
  reach: 12,
  vents: [
    { east: -40, north: 30 },
    { east: 45, north: -20 },
    { east: 10, north: 75 },
    { east: -70, north: -45 },
  ],
} as const;
