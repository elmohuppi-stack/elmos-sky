// Generative background music, made on the fly with Web Audio: slow modal pads in A over a low drone,
// sparse bell notes, and now and then a three-note "signal" with a long echo, a hint at the Cartographers'
// signal (GDD, section 1). Original; it never repeats exactly. The way it is built (pads, bells, a reverb
// from a decaying noise impulse) follows Oliversum's music, the harmony is FRONTIER's own: A Dorian with a
// Lydian F chord, quieter and slower, more searching than Oliversum's bright D major.

const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

// Am(add9), Fmaj7(#11), Em9, D/F#
const CHORDS = [
  [45, 52, 59, 60, 64],
  [41, 48, 52, 57, 59],
  [40, 47, 54, 55, 62],
  [42, 50, 57, 64, 66],
];
const BELLS = [69, 72, 76, 79, 81, 83, 88];
/** the signal: up a fifth, then down a step */
const SIGNAL = [76, 83, 81];
const CHORD_TIME = 11;

export class Music {
  private out: GainNode;
  private pad: BiquadFilterNode;
  private send: GainNode;
  private timer: number | null = null;
  private nextChord = 0;
  private nextBell = 0;
  private nextSignal = 0;
  private chord = 0;
  private droneGain: GainNode;

  constructor(private ctx: AudioContext, bus: AudioNode) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(bus);

    // a reverb from a decaying noise impulse, and a soft echo
    const len = Math.floor(ctx.sampleRate * 4.5);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.2;
    }
    const verb = ctx.createConvolver();
    verb.buffer = ir;
    const verbGain = ctx.createGain();
    verbGain.gain.value = 0.7;
    verb.connect(verbGain).connect(this.out);
    const delay = ctx.createDelay(2);
    delay.delayTime.value = 0.86;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const dl = ctx.createBiquadFilter();
    dl.type = 'lowpass';
    dl.frequency.value = 1500;
    delay.connect(dl).connect(fb).connect(delay);
    dl.connect(this.out);
    this.send = ctx.createGain();
    this.send.connect(verb);
    this.send.connect(delay);

    this.pad = ctx.createBiquadFilter();
    this.pad.type = 'lowpass';
    this.pad.frequency.value = 1100;
    this.pad.connect(this.out);
    this.pad.connect(this.send);

    // the drone: A1 and E2, breathing slowly through a filter
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 260;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain).connect(droneFilter.frequency);
    lfo.start();
    for (const [m, type] of [[33, 'sawtooth'], [40, 'triangle']] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = midi(m);
      o.connect(droneFilter);
      o.start();
    }
    droneFilter.connect(this.droneGain).connect(this.out);
    this.droneGain.connect(this.send);
  }

  setVolume(v: number) {
    this.out.gain.setTargetAtTime(v * 0.55, this.ctx.currentTime, 1.2);
  }

  start() {
    if (this.timer !== null) return;
    const t = this.ctx.currentTime + 0.2;
    this.nextChord = t;
    this.nextBell = t + 4;
    this.nextSignal = t + 25 + Math.random() * 30;
    this.droneGain.gain.setTargetAtTime(0.035, t, 3);
    this.timer = window.setInterval(() => this.tick(), 250);
  }

  stop() {
    if (this.timer === null) return;
    clearInterval(this.timer);
    this.timer = null;
    this.droneGain.gain.setTargetAtTime(0, this.ctx.currentTime, 1);
  }

  private tick() {
    const now = this.ctx.currentTime;
    while (this.nextChord < now + 1) {
      this.playChord(CHORDS[this.chord], this.nextChord);
      // mostly forward, sometimes a step back, so the order wanders
      this.chord = (this.chord + (Math.random() < 0.75 ? 1 : 3)) % CHORDS.length;
      this.nextChord += CHORD_TIME;
    }
    while (this.nextBell < now + 1) {
      this.playBell(BELLS[(Math.random() * BELLS.length) | 0], this.nextBell, 0.04);
      this.nextBell += 2.5 + Math.random() * 6;
    }
    while (this.nextSignal < now + 1) {
      SIGNAL.forEach((m, i) => this.playBell(m, this.nextSignal + i * 0.42, 0.05, true));
      this.nextSignal += 50 + Math.random() * 60;
    }
  }

  private playChord(notes: number[], t: number) {
    const ctx = this.ctx;
    const dur = CHORD_TIME + 5;
    notes.forEach((m, i) => {
      const g = ctx.createGain();
      // the notes come in one after another, like a slow arpeggio
      const s = t + i * 0.35;
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.04, s + 3.5);
      g.gain.setValueAtTime(0.04, t + CHORD_TIME - 1);
      g.gain.linearRampToValueAtTime(0, t + dur);
      g.connect(this.pad);
      for (const [type, cents] of [['triangle', -7], ['sine', 5]] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = midi(m);
        o.detune.value = cents;
        o.connect(g);
        o.start(s);
        o.stop(t + dur + 0.1);
      }
    });
  }

  /** a bell: a few partials with a fast attack and a long decay; the signal sounds glassier */
  private playBell(m: number, t: number, level: number, glassy = false) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    const dur = glassy ? 5 : 3.8;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.send);
    g.connect(this.out);
    const partials = glassy ? [[1, 1], [2.76, 0.3], [5.4, 0.12]] : [[1, 1], [2.01, 0.25], [3.98, 0.08]];
    for (const [mul, amp] of partials) {
      const o = ctx.createOscillator();
      o.frequency.value = midi(m) * mul;
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }
}
