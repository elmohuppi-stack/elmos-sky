// The ship's engines (GDD, section 11), in three styles for the choice in the listening mockup (klang.html):
//   A "heute":  the sound of 0.1.19: rushing noise, a low sawtooth hum and a soft turbine whine
//   B "Summen": electric: detuned sines that beat against each other, a pulse that quickens with thrust
//   C "Düse":   a jet: a deep roar, a rumble below it and a sputtering crackle at high thrust
// Hovering (engines pointing down) sounds a little lower and duller than flying.

export type EngineStyle = 'A' | 'B' | 'C';

export interface EngineFrame {
  /** thrust 0..1 */
  engine: number;
  hover: boolean;
  /** how much of it reaches the ear: in the ship near, outside only through the air */
  carry: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Engine {
  private sources: AudioScheduledSourceNode[] = [];
  private out: GainNode;
  private run: (f: EngineFrame, t: number) => void;
  private nextPop = 0;

  constructor(
    private ctx: BaseAudioContext,
    dest: AudioNode,
    private noise: AudioBuffer,
    readonly style: EngineStyle = 'A',
  ) {
    this.out = ctx.createGain();
    this.out.connect(dest);
    this.run = style === 'A' ? this.buildA() : style === 'B' ? this.buildB() : this.buildC();
  }

  update(f: EngineFrame) {
    this.run(f, this.ctx.currentTime);
  }

  /** fade out and stop (switching styles) */
  dispose() {
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.05);
    for (const s of this.sources) s.stop(t + 0.3);
    setTimeout(() => this.out.disconnect(), 400);
  }

  // ---- building blocks

  private loop(type: BiquadFilterType, freq: number, q: number, rate = 1) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = rate * rnd(0.85, 1.15);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.out);
    src.start(0, Math.random() * 2);
    this.sources.push(src);
    return { filter, gain };
  }

  private osc(type: OscillatorType, hz: number, to: AudioNode) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = hz;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(to);
    o.start();
    this.sources.push(o);
    return { o, g };
  }

  private lowpass(cut: number, to: AudioNode = this.out) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cut;
    f.connect(to);
    return f;
  }

  // ---- A: as in 0.1.19

  private buildA() {
    const rush = this.loop('lowpass', 300, 1.1, 1);
    const hum = this.osc('sawtooth', 48, this.lowpass(240));
    const whine = this.osc('triangle', 600, this.lowpass(3000));
    return (f: EngineFrame, t: number) => {
      const e = f.engine, k = 0.1, c = f.carry;
      rush.gain.gain.setTargetAtTime(e * 0.35 * c, t, k);
      rush.filter.frequency.setTargetAtTime((f.hover ? 200 : 300) + e * 1400, t, k);
      hum.o.frequency.setTargetAtTime((f.hover ? 52 : 42) + e * 50, t, k);
      hum.g.gain.setTargetAtTime(e * 0.09 * c, t, k);
      whine.o.frequency.setTargetAtTime(500 + e * 900, t, 0.3);
      whine.g.gain.setTargetAtTime(e * 0.018 * c, t, k);
    };
  }

  // ---- B: electric hum

  private buildB() {
    const ctx = this.ctx;
    // the tones go through a tremolo: a gain whose level an oscillator moves between about 0.55 and 1
    const trem = ctx.createGain();
    trem.gain.value = 0.78;
    const cut = this.lowpass(900, trem);
    trem.connect(this.out);
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = 5;
    depth.gain.value = 0.22;
    lfo.connect(depth).connect(trem.gain);
    lfo.start();
    this.sources.push(lfo);
    const a = this.osc('sine', 90, cut), b = this.osc('sine', 90.6, cut), fifth = this.osc('triangle', 135, cut), sub = this.osc('sine', 45, this.out);
    const hiss = this.loop('highpass', 3500, 0.7, 1);
    return (f: EngineFrame, t: number) => {
      const e = f.engine, k = 0.12, c = f.carry;
      const base = (f.hover ? 96 : 84) + e * 70;
      a.o.frequency.setTargetAtTime(base, t, k);
      b.o.frequency.setTargetAtTime(base * 1.007, t, k);
      fifth.o.frequency.setTargetAtTime(base * 1.5, t, k);
      sub.o.frequency.setTargetAtTime(base / 2, t, k);
      a.g.gain.setTargetAtTime(e * 0.1 * c, t, k);
      b.g.gain.setTargetAtTime(e * 0.1 * c, t, k);
      fifth.g.gain.setTargetAtTime(e * e * 0.05 * c, t, k);
      sub.g.gain.setTargetAtTime(e * 0.12 * c, t, k);
      cut.frequency.setTargetAtTime((f.hover ? 700 : 1000) + e * 1600, t, k);
      lfo.frequency.setTargetAtTime(4 + e * 11, t, 0.2);
      hiss.gain.gain.setTargetAtTime(e * (f.hover ? 0.02 : 0.012) * c, t, k);
    };
  }

  // ---- C: jet

  private buildC() {
    const ctx = this.ctx;
    const roar = this.loop('lowpass', 200, 0.6, 0.5);
    const body = this.loop('bandpass', 700, 0.8, 0.8);
    const rumble = this.osc('sine', 34, this.out);
    // a sputter: noise gated by a sawtooth (0..1), its rate wandering a little each frame
    const gate = ctx.createGain();
    gate.gain.value = 0.5;
    const crackle = this.loop('bandpass', 1800, 1, 1.2);
    crackle.gain.disconnect();
    crackle.gain.connect(gate).connect(this.out);
    const saw = ctx.createOscillator(), sd = ctx.createGain();
    saw.type = 'sawtooth';
    saw.frequency.value = 17;
    sd.gain.value = 0.5;
    saw.connect(sd).connect(gate.gain);
    saw.start();
    this.sources.push(saw);
    return (f: EngineFrame, t: number) => {
      const e = f.engine, k = 0.12, c = f.carry;
      roar.gain.gain.setTargetAtTime(e * 0.3 * c, t, k);
      roar.filter.frequency.setTargetAtTime((f.hover ? 150 : 230) + e * 1100, t, k);
      body.gain.gain.setTargetAtTime(e * e * 0.06 * c, t, k);
      body.filter.frequency.setTargetAtTime((f.hover ? 500 : 750) + e * 900, t, k);
      rumble.o.frequency.setTargetAtTime(32 + e * 24, t, k);
      rumble.g.gain.setTargetAtTime(e * 0.1 * c, t, k);
      crackle.gain.gain.setTargetAtTime(Math.pow(e, 1.6) * 0.05 * c, t, k);
      saw.frequency.setTargetAtTime(rnd(12, 26), t, 0.05);
      // single pops, more with thrust
      if (t >= this.nextPop) {
        if (e > 0.25 && c > 0.05) this.pop(t + 0.02, e * c);
        this.nextPop = t + rnd(0.04, 0.4) / (0.2 + e);
      }
    };
  }

  private pop(s: number, loud: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = rnd(1200, 2400);
    // linear from silence: with exponential ramps some pops came out ten times too loud
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(0.03 * loud, s + 0.002);
    g.gain.linearRampToValueAtTime(0, s + 0.02);
    src.connect(f).connect(g).connect(this.out);
    src.start(s, Math.random() * 1.5);
    src.stop(s + 0.03);
  }
}
