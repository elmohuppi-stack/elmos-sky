/**
 * the bubble trail on Mira (Plan 4.8): plants on the sea floor that breathe out bubbles, in a line from the shallows
 * down to the deepest place the search finds near the start. Each plant is a sign for the one below it: the bubbles
 * come up from the depth, and the line leads there. Tauchgerät II stays a comfort (more air), not a gate.
 * The search covers `radius` metres round the start, `bearings` directions and `steps` distances in each.
 */
export const MIRA_BUBBLES = {
  body: 'mira',
  radius: 1500,
  bearings: 12,
  steps: 8,
  /** plants on the line down, and bubbles each one gives off */
  plants: 6,
  bubbles: 7,
  /** the plants must lie at least this many metres under the surface to count as deep */
  deep: 0.5,
  /** metres a bubble rises before it is gone */
  rise: 3,
} as const;
