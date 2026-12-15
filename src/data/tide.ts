/**
 * the tide on Mira (Plan 4.2): the whole sea rises and falls with the game's time, as Pip's pull does. A uniform
 * level, not a bulge towards Pip: the sea surface is a sphere (world.ts), so one level is what it can show. Half of
 * Pip's circle (750 s) makes one tide; the ground does not change, only the water line moves over it.
 */
export const MIRA_TIDE = {
  /** metres above and below the sea's base level */
  amplitude: 1.2,
  /** seconds from one high tide to the next */
  period: 750,
} as const;
