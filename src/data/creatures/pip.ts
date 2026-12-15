import type { CreatureData } from '../types';

/**
 * the animals of Pip (Plan 5.10, Frage 33): a companion that hovers near the walker. It comes along when the walker
 * goes off over the grey ground and waits a few metres away, like a lantern. Placed in metres from the first spawn
 * place, Tiefland (data/sites/planets.ts), within 30 m of it.
 */
export const PIP_CREATURES: CreatureData[] = [
  { id: 'begleiter-1', body: 'pip', kind: 'begleiter', east: 12, north: -10 },
];
