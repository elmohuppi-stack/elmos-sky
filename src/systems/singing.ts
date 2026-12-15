// Singing in the deep (Plan 5.10, Frage 33): from a depth of SINGING.depth metres under Mira's sea a low chord
// sounds now and then, from a fixed sequence, so the same dive always sounds the same. The visible counterpart is
// the bubble plants on the sea floor (world/bubbles.ts), which show the depth. The timer is pure; the sound is in
// main.ts. No DOM.

export const SINGING = {
  /** deeper than this (m under the sea), the sea sings */
  depth: 8,
  /** seconds between two chords */
  every: 9,
  /** the chords (Hz): a low minor, then a suspended one, then a fall */
  chords: [
    [196, 233, 294],
    [220, 262, 330],
    [175, 220, 262],
  ],
};

export class Singing {
  private next = -1;
  private i = 0;

  /** the chord to sing at time now (s) in a depth (m under the sea; 0 above it), or null. The first comes half a period in */
  due(now: number, depth: number): number[] | null {
    if (depth < SINGING.depth) {
      this.next = -1;
      return null;
    }
    if (this.next < 0) {
      this.next = now + SINGING.every * 0.5;
      return null;
    }
    if (now < this.next) return null;
    this.next = now + SINGING.every;
    const chord = SINGING.chords[this.i % SINGING.chords.length];
    this.i++;
    return chord;
  }
}
