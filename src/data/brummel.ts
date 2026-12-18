// Brummel, the ship's computer (Phase 5): a dry, friendly voice with a little humour, in German only. It speaks
// in short notes (toast, prefixed "Brummel:") at the moments the player needs a hint; never more than one line.
export const BRUMMEL = {
  observatorium: 'Brummel: Eine Säule mit Schlitz und vier Pfeiler im Kreis. Sie wartet auf etwas am Himmel. Sehen Sie nach, wo Dorn steht.',
  schatten: 'Brummel: Im Sand liegt ein Zeichen, das nur im Schatten der Säule erscheint. Der Schatten wandert. Warten Sie, bis er den Sand trifft, und lesen Sie das Zeichen dann.',
  signal: 'Brummel: Ein Signal aus dem Sand. Stimmen Sie den Empfänger mit [ und ] ab und drehen Sie die Nase darauf, bis es klar kommt.',
  begruessung: 'Brummel: Guten Tag. Ich bin der Bordcomputer. Der Absturz war nicht Ihre Schuld, das Triebwerk schon. Ihr Auftrag steht im Codex (TAB).',
  /** the first greeting in the mode Freiflug: the ship is whole, the engine is repaired */
  begruessungFreiflug: 'Brummel: Guten Tag. Ich bin der Bordcomputer. Das Schiff ist heil, Sie können sofort starten.',
  steuerung: 'Brummel: Mit W, A, S, D gehen Sie, mit der Maus sehen Sie sich um. Alle Tasten stehen im Menü (Tab) unter Hilfe.',
  triebwerk: 'Brummel: Das Triebwerk hat Mineralien und Kristalle gern. Die Forschungsstation (I) weiß, wie man es repariert. Der Weg steht im Codex (TAB).',
  abbau: 'Brummel: Auf ein Vorkommen zielen und B halten, bis der Strahl es abgebaut hat. Danach braucht es eine halbe Minute.',
  gebaut: 'Brummel: Gebaut. Ich habe es mir notiert, damit es nicht wieder kaputtgeht.',
  maschine: 'Brummel: Die Maschine läuft. Ob das gut ist, sagt mir niemand.',
  weg: 'Brummel: Im flachen Licht liegen helle Steine im Gras, in einer Reihe. Sie kommen von der Höhle und zeigen auf die Stelle, auf die die Adern zeigen.',
  waerme: 'Brummel: Hier steigt warme Luft aus dem Boden. Solange man darin steht, friert man nicht.',
  nichtGelandet: 'Brummel: Die Station arbeitet nur, wenn das Schiff auf dem Boden steht.',
} as const;

/**
 * Brummel with each fragment of the signal (Plan 5.9, Frage 34): one stage per fragment found, each more willful,
 * so the ship's computer grows its own mind as the network's pieces come in.
 */
export const BRUMMEL_FRAGMENTE: readonly string[] = [
  'Brummel: Ein Bruchstück eines Signals. Ich habe es mir angehört und behalte meine Meinung. Vorerst.',
  'Brummel: Das zweite Bruchstück. Ich habe inzwischen eine Theorie und finde sie gut. Sie finden sie vermutlich weniger gut.',
  'Brummel: Drei. Ich weiß, was die Frequenzen sagen wollen, und ich sage es Ihnen nicht, bevor Sie fragen. Sie fragen nicht. Das fällt mir auf.',
  'Brummel: Alle vier. Ab jetzt sage ich, was ich denke, auch ungefragt. Glas steht auf meiner Liste ganz oben.',
];

/** the line for the number of fragments known so far (at least one): the stage of Brummel's mind */
export function fragmentLine(known: number): string {
  return BRUMMEL_FRAGMENTE[Math.min(BRUMMEL_FRAGMENTE.length, Math.max(1, known)) - 1];
}

/**
 * Brummel's hint for a stuck player (Plan 4.10), in three steps: the place of the open question, what the player has
 * already seen, and how the pieces belong together (a guess asks for the pairing). `seen` are the names of the entries
 * the question rests on.
 */
export function hintText(step: number, place: string, seen: string[], guess: boolean): string {
  const both = seen.join(' und ');
  if (step <= 1) return `Brummel: Das Ziel liegt: ${place}.`;
  if (step === 2) return `Brummel: Sie haben schon ${both} gesehen. Sehen Sie noch einmal hin.`;
  return guess ? `Brummel: Legen Sie ${both} im Codex unter Vermuten zusammen.` : `Brummel: Die Verbindung liegt zwischen ${both}.`;
}

/**
 * Brummel's hint for the ship's goal (the engine, systems/goal.ts), in the same three steps as the hints for a question:
 * the place, what is still short, and what to do once it is carried. `short` is empty once the cost is carried.
 */
export function goalHintText(step: number, short: string): string {
  if (step <= 1) return 'Brummel: Das Triebwerk ist noch nicht fertig. Mineralien und Kristalle gibt es nahe der Absturzstelle.';
  if (step === 2) return short ? `Brummel: Es fehlen noch ${short}.` : 'Brummel: Genug beisammen. Die Forschungsstation (I) im Schiff baut das Triebwerk.';
  return short
    ? 'Brummel: Auf ein Vorkommen zielen und B halten. Ein Kristall-Vorkommen gibt nur ein Stück und wächst nach einer halben Minute nach.'
    : 'Brummel: Ins Schiff gehen (E), dann an der Forschungsstation (I) bauen.';
}
