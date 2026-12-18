// The two ways to play, chosen on the start screen. Gestrandet: the ship is broken at the crash, and the engine
// must be repaired at the research station before it starts. Freiflug: the ship is whole and flies from the start.
// Game content as data (no DOM, no Three.js); the choice itself is kept in the settings (src/settings.ts).

export type Modus = 'gestrandet' | 'freiflug';

export const MODI: Record<Modus, { label: string; text: string }> = {
  gestrandet: {
    label: 'Gestrandet',
    text: 'Das Triebwerk ist beim Absturz kaputt. Die Forschungsstation repariert es, dann startet das Schiff.',
  },
  freiflug: {
    label: 'Freiflug',
    text: 'Das Schiff ist heil und fliegt von Anfang an. Die Reparatur des Triebwerks entfällt.',
  },
};

/** the blueprints that count as built in a mode, whatever the save game says */
export const MODUS_GIVEN: Record<Modus, readonly string[]> = {
  gestrandet: [],
  freiflug: ['triebwerk'],
};
