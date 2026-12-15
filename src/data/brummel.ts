// Brummel, the ship's computer (Phase 5): a dry, friendly voice with a little humour, in German only. It speaks
// in short notes (toast, prefixed "Brummel:") at the moments the player needs a hint; never more than one line.
export const BRUMMEL = {
  observatorium: 'Brummel: Eine Säule mit Schlitz und vier Pfeiler im Kreis. Sie wartet auf etwas am Himmel. Sehen Sie nach, wo Dorn steht.',
  schatten: 'Brummel: Im Sand liegt ein Zeichen, das nur im Schatten der Säule erscheint. Der Schatten wandert. Warten Sie, bis er den Sand trifft, und lesen Sie das Zeichen dann.',
  signal: 'Brummel: Ein Signal aus dem Sand. Stimmen Sie den Empfänger mit [ und ] ab und drehen Sie die Nase darauf, bis es klar kommt.',
  begruessung: 'Brummel: Guten Tag. Ich bin der Bordcomputer. Der Absturz war nicht Ihre Schuld, das Triebwerk schon.',
  steuerung: 'Brummel: Mit W, A, S, D gehen Sie, mit der Maus sehen Sie sich um. Alle Tasten stehen unter Steuerung, auf dem Startbildschirm.',
  triebwerk: 'Brummel: Das Triebwerk hat Mineralien und Kristalle gern. Die Forschungsstation (I) weiß, wie man es repariert.',
  abbau: 'Brummel: Auf ein Vorkommen zielen und B halten, bis der Strahl es abgebaut hat. Danach braucht es eine Minute.',
  inventarVoll: 'Brummel: Das Inventar ist voll. Ich rechne nicht mit Ihrer Geduld, aber mit meinem Platz.',
  gebaut: 'Brummel: Gebaut. Ich habe es mir notiert, damit es nicht wieder kaputtgeht.',
  maschine: 'Brummel: Die Maschine läuft. Ob das gut ist, sagt mir niemand.',
  weg: 'Brummel: Im flachen Licht liegen helle Steine im Gras, in einer Reihe. Sie kommen von der Höhle und zeigen auf die Stelle, auf die die Adern zeigen.',
  waerme: 'Brummel: Hier steigt warme Luft aus dem Boden. Solange man darin steht, friert man nicht.',
  nichtGelandet: 'Brummel: Die Station arbeitet nur, wenn das Schiff auf dem Boden steht.',
} as const;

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
