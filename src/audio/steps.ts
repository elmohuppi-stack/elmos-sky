// Footsteps that depend on the ground (GDD, section 11): grass, sand, rock, snow, and on Pip, without air, only
// the dull knock that comes through the suit. Synthesised from short bursts of filtered noise and a low thud.
// Three styles for the choice in the listening mockup (klang.html):
//   heute: the thump of 0.1.19 everywhere, silent without air
//   A "weich":    quiet, rounded, the ground only hinted at
//   B "deutlich": louder, each ground clearly its own (crackle, grains, a knock on rock, crunch in snow)

export type Surface = 'grass' | 'sand' | 'rock' | 'snow' | 'suit';
export type StepStyle = 'heute' | 'A' | 'B';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Steps {
  private foot = 1;

  constructor(
    private ctx: BaseAudioContext,
    private out: AudioNode,
    private noise: AudioBuffer,
    public style: StepStyle = 'A',
  ) {}

  /** one step; air 0..1 around the walker; run makes it a little harder and shorter */
  step(surface: Surface, air: number, run = false, when = this.ctx.currentTime) {
    const s = when;
    if (this.style === 'heute') {
      if (air > 0.05) this.thump(s, 0.06 + Math.random() * 0.05, 900 + Math.random() * 500);
      return;
    }
    if (surface !== 'suit' && air < 0.05) return;
    this.foot = -this.foot;
    const pan = this.foot * 0.08;
    const b = this.style === 'B';
    // loudness: the style, running, a little variation, and the air for the sounds that travel through it
    const k = (b ? 3 : 1.8) * (run ? 1.25 : 1) * rnd(0.8, 1.15) * (surface === 'suit' ? 1 : Math.min(1, air * 1.2));
    const v = rnd(0.88, 1.12);
    switch (surface) {
      case 'grass':
        this.burst(s, 'bandpass', 1500 * v, 0.7, 0.006, 0.09, 0.05 * k, pan);
        this.burst(s + 0.025, 'highpass', 4200 * v, 0.7, 0.004, 0.07, 0.016 * k, pan);
        this.thud(s, 85 * v, 0.09, 0.03 * k, pan);
        if (b) for (let i = 0; i < 3; i++) this.burst(s + rnd(0.01, 0.07), 'bandpass', rnd(2800, 4200), 4, 0.001, 0.012, 0.03 * k, pan);
        break;
      case 'sand':
        this.burst(s, 'lowpass', 1300 * v, 0.5, 0.02, 0.17, 0.07 * k, pan);
        this.thud(s, 70 * v, 0.08, 0.018 * k, pan);
        if (b) for (let i = 0; i < 9; i++) this.burst(s + rnd(0.01, 0.13), 'highpass', rnd(4500, 6500), 0.7, 0.001, 0.008, 0.016 * k, pan);
        break;
      case 'rock':
        this.burst(s, 'bandpass', 2700 * v, 2, 0.001, 0.03, 0.06 * k, pan);
        this.thud(s, 140 * v, 0.08, 0.05 * k, pan, 60);
        if (b) {
          this.tock(s, 720 * v, 0.05, 0.018 * k, pan);
          this.burst(s + 0.045, 'bandpass', 1200 * v, 1.2, 0.01, 0.07, 0.02 * k, pan);
        }
        break;
      case 'snow': {
        const n = b ? 12 : 6;
        for (let i = 0; i < n; i++) this.burst(s + rnd(0, 0.14), 'bandpass', rnd(900, 1900), 3, 0.002, 0.016, 0.1 * k, pan);
        this.burst(s, 'lowpass', 600 * v, 0.6, 0.01, 0.12, 0.06 * k, pan);
        break;
      }
      case 'suit':
        // no air: what comes through the boots and the suit, dull and low
        this.thud(s, 55 * v, 0.16, 0.06 * k, 0, 30);
        this.burst(s, 'lowpass', 260 * v, 0.7, 0.004, 0.07, 0.04 * k, 0);
        if (b) this.tock(s + 0.02, 180 * v, 0.04, 0.012 * k, 0);
        break;
    }
  }

  /** a short burst of filtered noise */
  private burst(s: number, type: BiquadFilterType, freq: number, q: number, attack: number, decay: number, gain: number, pan: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = rnd(0.8, 1.2);
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), s + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, s + attack + decay);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    src.connect(f).connect(g).connect(p).connect(this.out);
    src.start(s, Math.random() * 1.5);
    src.stop(s + attack + decay + 0.02);
  }

  /** a low thud falling in pitch */
  private thud(s: number, hz: number, decay: number, gain: number, pan: number, to = 35) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(hz, s);
    o.frequency.exponentialRampToValueAtTime(to, s + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), s + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, s + decay);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.connect(g).connect(p).connect(this.out);
    o.start(s);
    o.stop(s + decay + 0.02);
  }

  /** a short pitched knock */
  private tock(s: number, hz: number, decay: number, gain: number, pan: number) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = hz;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), s + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, s + decay);
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    o.connect(g).connect(p).connect(this.out);
    o.start(s);
    o.stop(s + decay + 0.02);
  }

  /** the step of 0.1.19: noise and a low thump (Sound.thump) */
  private thump(t: number, s: number, bright: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.6 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = bright + s * 1500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 + s * 0.5, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08 + s * 0.35);
    src.connect(f).connect(g).connect(this.out);
    src.start(t, Math.random());
    src.stop(t + 0.6);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90 + s * 40, t);
    o.frequency.exponentialRampToValueAtTime(35, t + 0.25);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.04 + s * 0.5, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og).connect(this.out);
    o.start(t);
    o.stop(t + 0.35);
  }
}
