/**
 * the path on Mira (Plan 3.5, the "Tageszeit-Weg"): pale stones in a line from the cave to the survey point. They
 * lie in the ground only in the low light of morning and evening, and only once the codex has drawn the conclusion
 * `gate` (a guess confirmed by the find it names). No knowledge of the place is given away: the path shows where to
 * look, the light decides when. `window` is the sun's height over the horizon (dot of the up direction and the sun).
 */
export const MIRA_WEG = {
  body: 'mira',
  /** the cave's entrance is where the path starts (data/cave/mira.ts) */
  from: 'hoehle-1',
  /** the survey point it leads to (data/finds/mira.ts) */
  to: 'vermessungspunkt-1',
  /** the codex conclusion that must stand before the path can be seen */
  gate: 'vermessen',
  /** stones along the way, the ends included */
  stones: 7,
  /** sun height from -0.1 (just below the horizon) to 0.25 (low, about 15 degrees) */
  window: [-0.1, 0.25] as const,
};
