// Mira's soundscape (GDD, section 11): wind, leaves in the forest, surf at the coast, and life that changes
// with the time of day. Synthesised, no files. Two styles for the choice in the listening mockup (klang.html):
//   A "vertraut": birds by day, cicadas on the savanna, crickets at night
//   B "fremd":    warbling calls by day, a buzzing on the savanna, glass pings and low hoots at night
// The beds (wind, leaves, surf, cicadas) are looping noise through filters; the calls are short oscillator
// phrases, planned a little ahead on the audio clock so they keep time even when frames stutter.
// On the planets of their own (Dorn, Esse, Glas) the same beds carry their own sounds (scenic): no birds or
// insects, but sand hissing in the gusts, a rumble with cracks, and glass chimes in the cold wind.

import type { Scenery } from '../data/types';

export type AmbienceStyle = 'A' | 'B';

export interface AmbienceFrame {
  /** air around the listener, 0 (space) .. 1 (ground) */
  air: number;
  /** daylight, 0 (night) .. 1 (day) */
  day: number;
  /** how close the listener is to the ground, 1 on it, 0 high above: life is heard only near it */
  near: number;
  /** the sea is near, 0..1 */
  coast: number;
  /** forest around, 0..1 */
  lush: number;
  /** dry land (savanna), 0..1 */
  dry: number;
  /** in the ship: everything outside is muffled */
  inShip: boolean;
}

interface Bed {
  filter: BiquadFilterNode;
  gain: GainNode;
}

interface Voice {
  next: number;
  period: number;
  hz: number;
  pan: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

export class Ambience {
  private bus: GainNode;
  private shell: BiquadFilterNode;
  private out: GainNode;
  private wind: Bed;
  private leaves: Bed;
  private surf: Bed;
  private cicada: Bed;
  private trem: OscillatorNode;
  private gust = 0.5;
  private gustAt = 0;
  private nextCall = 0;
  private nextPing = 0;
  private nextHoot = 0;
  private lastSwell = 0;
  private crickets: Voice[] = [];
  /** the planet of its own under the listener, or undefined for Mira */
  private world: Scenery | undefined;

  constructor(
    private ctx: BaseAudioContext,
    dest: AudioNode,
    private noise: AudioBuffer,
    public style: AmbienceStyle = 'A',
  ) {
    this.out = ctx.createGain();
    this.out.connect(dest);
    this.shell = ctx.createBiquadFilter();
    this.shell.type = 'lowpass';
    this.shell.frequency.value = 16000;
    this.shell.connect(this.out);
    this.bus = ctx.createGain();
    this.bus.connect(this.shell);

    this.wind = this.bed('bandpass', 350, 0.5, 0.6);
    this.leaves = this.bed('highpass', 2600, 0.5, 1.1);
    this.surf = this.bed('lowpass', 500, 0.6, 0.5);
    // cicadas: a narrow band of noise, chopped quickly by a tremolo
    this.cicada = this.bed('bandpass', 5200, 7, 1);
    const chop = ctx.createGain();
    chop.gain.value = 0.5;
    this.cicada.gain.disconnect();
    this.cicada.gain.connect(chop).connect(this.bus);
    this.trem = ctx.createOscillator();
    this.trem.type = 'square';
    this.trem.frequency.value = 42;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    this.trem.connect(depth).connect(chop.gain);
    this.trem.start();

    for (let i = 0; i < 3; i++) this.crickets.push({ next: 0, period: rnd(0.55, 0.9), hz: rnd(4300, 4900), pan: -0.7 + i * 0.7 + rnd(-0.15, 0.15) });
  }

  private bed(type: BiquadFilterType, freq: number, q: number, rate: number): Bed {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = rate * rnd(0.9, 1.1);
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.bus);
    src.start(0, Math.random() * 2);
    return { filter, gain };
  }

  setStyle(style: AmbienceStyle) {
    this.style = style;
  }

  /** about every frame */
  update(f: AmbienceFrame) {
    const ctx = this.ctx, t = ctx.currentTime;
    const life = f.air * f.near;

    // in the ship the world outside comes through the hull: dull and quieter
    this.shell.frequency.setTargetAtTime(f.inShip ? 650 : 16000, t, 0.15);
    this.out.gain.setTargetAtTime(f.inShip ? 0.45 : 1, t, 0.15);

    // on a planet of its own its soundscape instead of Mira's
    if (this.world) {
      this.scenic(f, t);
      return;
    }

    // wind: always a little, in gusts, stronger higher up
    this.gusts(t);
    const g = this.gust;
    this.wind.gain.gain.setTargetAtTime(f.air * (0.03 + 0.06 * g) * (0.7 + 1.1 * (1 - f.near)), t, 1.2);
    this.wind.filter.frequency.setTargetAtTime(260 + 300 * g + 200 * (1 - f.near), t, 1.5);

    // leaves rustle in the forest with the gusts, unsteady
    const leaf = life * f.lush * (0.004 + 0.03 * g * g);
    this.leaves.gain.gain.setTargetAtTime(leaf * rnd(0.5, 1.4), t, 0.06);

    // surf: a swell every seven seconds or so, and a wash running up the beach after each crest
    const period = 7.3, ph = (t % period) / period;
    const swell = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
    const sea = f.coast * f.air * (0.4 + 0.6 * f.near);
    this.surf.gain.gain.setTargetAtTime(sea * (0.025 + 0.09 * swell * swell), t, 0.3);
    this.surf.filter.frequency.setTargetAtTime(280 + 800 * swell, t, 0.3);
    if (this.lastSwell < 0.6 && ph >= 0.6 && sea > 0.02) this.wash(t, sea);
    this.lastSwell = ph;

    // savanna by day: cicadas (A) or a slower, lower buzz (B), coming and going in waves
    const hot = life * f.dry * f.day;
    const wave = 0.55 + 0.45 * Math.sin(t * 0.35);
    this.cicada.gain.gain.setTargetAtTime(hot * wave * (this.style === 'A' ? 0.05 : 0.045), t, 0.4);
    this.cicada.filter.frequency.setTargetAtTime(this.style === 'A' ? 5200 : 1900, t, 0.2);
    this.cicada.filter.Q.setTargetAtTime(this.style === 'A' ? 7 : 4, t, 0.2);
    this.trem.frequency.setTargetAtTime(this.style === 'A' ? 42 : 13, t, 0.2);

    // day calls: more in the forest, fewer on the savanna and at the coast
    const dayLife = life * f.day * Math.min(1, 0.35 + 0.9 * f.lush + 0.3 * (1 - f.dry) - 0.25 * f.coast);
    if (t >= this.nextCall) {
      if (dayLife > 0.04 && Math.random() < 0.4 + 0.6 * dayLife) (this.style === 'A' ? this.bird : this.warble).call(this, t + 0.05, dayLife);
      this.nextCall = t + rnd(0.8, 3.5) / (0.3 + dayLife);
    }

    // night
    const night = life * (1 - f.day) * (1 - 0.5 * f.coast);
    if (this.style === 'A') {
      for (const v of this.crickets) {
        if (v.next < t) v.next = t + rnd(0, v.period);
        while (v.next < t + 0.25) {
          if (night > 0.03) this.chirp(v.next, v, night);
          v.next += v.period * rnd(0.93, 1.07);
        }
      }
    } else {
      if (t >= this.nextPing) {
        if (night > 0.05) this.ping(t + 0.05, night);
        this.nextPing = t + rnd(0.7, 3.2);
      }
      if (t >= this.nextHoot) {
        if (night > 0.1 && f.lush + (1 - f.dry) > 0.6) this.hoot(t + 0.05, night);
        this.nextHoot = t + rnd(5, 13);
      }
    }
  }

  /** the planet under the listener (undefined: Mira); set about every frame */
  setWorld(scenery: Scenery | undefined) {
    this.world = scenery;
  }

  /** a new gust every second or so: the wind's strength for the next few seconds */
  private gusts(t: number) {
    if (t >= this.gustAt) {
      this.gust = rnd(0.15, 1);
      this.gustAt = t + rnd(1.5, 5);
    }
  }

  /** another planet's soundscape: the wind over its own ground; on Dorn sand hisses in the gusts, on Esse a
   *  low rumble with cracks in the crust, on Glas glass chimes in the cold wind. No life: the beds for birds and
   *  insects stay silent there. The sound is only heard near the ground (f.near). */
  private scenic(f: AmbienceFrame, t: number) {
    const kind = this.world!;
    this.gusts(t);
    const g = this.gust, near = f.near, air = f.air;
    const windK = kind === 'eis' ? 1.2 : kind === 'wueste' ? 1.5 : 0.8;
    this.wind.gain.gain.setTargetAtTime(air * (0.04 + 0.07 * g) * windK * (0.6 + 0.6 * (1 - near)), t, 1.2);
    this.wind.filter.frequency.setTargetAtTime(kind === 'eis' ? 1000 + 400 * g : kind === 'wueste' ? 320 + 200 * g : 160 + 120 * g, t, 1.5);

    // desert: sand hissing in the gusts, brighter than leaves
    const hiss = kind === 'wueste' ? air * near * (0.004 + 0.035 * g * g) : 0;
    this.leaves.filter.frequency.setTargetAtTime(3600, t, 0.5);
    this.leaves.gain.gain.setTargetAtTime(hiss * rnd(0.5, 1.4), t, 0.06);

    // volcano: a low rumble that swells slowly (the surf bed, lowered)
    const swell = 0.6 + 0.4 * Math.sin(t * 0.23);
    this.surf.gain.gain.setTargetAtTime(kind === 'vulkan' ? air * (0.1 + 0.05 * swell) : 0, t, 0.5);
    this.surf.filter.frequency.setTargetAtTime(90 + 40 * g, t, 0.5);

    // no insects anywhere else
    this.cicada.gain.gain.setTargetAtTime(0, t, 0.4);

    // glass chimes in the cold, every few seconds; cracks in the crust, now and then
    if (kind === 'eis' && t >= this.nextPing) {
      if (air * near > 0.05) this.ping(t + 0.05, 1);
      this.nextPing = t + rnd(3, 9);
    }
    if (kind === 'vulkan' && t >= this.nextHoot) {
      if (air * near > 0.05) this.crack(t + 0.05, air * near);
      this.nextHoot = t + rnd(2, 6);
    }
  }

  /** a crack in the crust: a short click of high noise */
  private crack(s: number, life: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = rnd(0.8, 1.6);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = rnd(900, 1800);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(0.05 * life, s + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, s + rnd(0.08, 0.2));
    src.connect(f).connect(g).connect(this.voice(rnd(-0.8, 0.8), Math.random() * 0.5));
    src.start(s, Math.random() * 1.5);
    src.stop(s + 0.25);
  }

  /** stop everything that is planned ahead and fade out */
  silence() {
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.1);
  }

  // ---- building blocks: a voice going through a panner (and a lowpass for distance)

  private voice(pan: number, far: number) {
    const ctx = this.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 9000 - far * 6000;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    lp.connect(p).connect(this.bus);
    return lp;
  }

  /** one oscillator note gliding from f0 to f1; gain envelope with a quick attack */
  private note(to: AudioNode, s: number, f0: number, f1: number, dur: number, gain: number, type: OscillatorType = 'sine', attack = 0.01) {
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, s);
    o.frequency.exponentialRampToValueAtTime(f1, s + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, s);
    g.gain.exponentialRampToValueAtTime(gain, s + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g).connect(to);
    o.start(s);
    o.stop(s + dur + 0.02);
    return o;
  }

  private wash(t: number, sea: number) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.6;
    f.frequency.setValueAtTime(2600, t);
    f.frequency.exponentialRampToValueAtTime(800, t + 2.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 * sea, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    src.connect(f).connect(g).connect(this.bus);
    src.start(t, Math.random());
    src.stop(t + 2.7);
  }

  // ---- A: familiar

  /** a bird: a series of short "tsiep"s, a two-note whistle or a trill */
  private bird(s: number, life: number) {
    const far = Math.random();
    const out = this.voice(rnd(-0.8, 0.8), far);
    const loud = (0.035 + 0.035 * life) * (1 - 0.6 * far);
    const kind = Math.floor(Math.random() * 3), up = rnd(0.9, 1.15);
    if (kind === 0) {
      const n = 3 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) this.note(out, s + i * 0.11, 4300 * up, 3000 * up, 0.07, loud);
    } else if (kind === 1) {
      this.note(out, s, 2350 * up, 2450 * up, 0.18, loud, 'sine', 0.03);
      this.note(out, s + 0.24, 2900 * up, 3150 * up, 0.3, loud, 'sine', 0.03);
      if (Math.random() < 0.5) this.note(out, s + 0.62, 2900 * up, 3150 * up, 0.3, loud * 0.8, 'sine', 0.03);
    } else {
      const n = 10 + Math.floor(Math.random() * 6);
      for (let i = 0; i < n; i++) this.note(out, s + i * 0.045, (i % 2 ? 3300 : 3700) * up, (i % 2 ? 3500 : 3500) * up, 0.032, loud * (1 - i / (n * 1.6)));
    }
  }

  /** a cricket: three quick pulses at one pitch */
  private chirp(s: number, v: Voice, night: number) {
    const ctx = this.ctx;
    const out = this.voice(v.pan, 0.2);
    const o = ctx.createOscillator();
    o.frequency.value = v.hz;
    const g = ctx.createGain();
    const loud = 0.012 + 0.016 * night;
    g.gain.setValueAtTime(0, s);
    for (let i = 0; i < 3; i++) {
      const p = s + i * 0.045;
      g.gain.setValueAtTime(0, p);
      g.gain.linearRampToValueAtTime(loud, p + 0.006);
      g.gain.linearRampToValueAtTime(0, p + 0.022);
    }
    o.connect(g).connect(out);
    o.start(s);
    o.stop(s + 0.16);
  }

  // ---- B: strange

  /** a warbling call: a gliding tone with a quick vibrato, sometimes answered a little higher */
  private warble(s: number, life: number) {
    const ctx = this.ctx;
    const far = Math.random();
    const out = this.voice(rnd(-0.8, 0.8), far);
    const loud = (0.03 + 0.03 * life) * (1 - 0.6 * far);
    const kind = Math.floor(Math.random() * 3);
    if (kind === 0) {
      const base = rnd(700, 1200), dur = rnd(0.5, 0.9);
      const o = this.note(out, s, base, base * rnd(1.3, 1.7), dur, loud, 'triangle', 0.08);
      const lfo = ctx.createOscillator(), dep = ctx.createGain();
      lfo.frequency.value = rnd(9, 14);
      dep.gain.value = base * 0.07;
      lfo.connect(dep).connect(o.frequency);
      lfo.start(s);
      lfo.stop(s + dur + 0.02);
    } else if (kind === 1) {
      const n = 2 + Math.floor(Math.random() * 2), base = rnd(1300, 1800);
      for (let i = 0; i < n; i++) this.note(out, s + i * 0.42, base * (1 + i * 0.12), base * 0.4 * (1 + i * 0.12), 0.34, loud, 'sine', 0.02);
    } else {
      // bubbles: a few quick rising blips
      const n = 4 + Math.floor(Math.random() * 4), base = rnd(900, 1400);
      for (let i = 0; i < n; i++) this.note(out, s + i * 0.08 + rnd(0, 0.03), base * rnd(0.9, 1.1), base * 2.2, 0.06, loud * 0.8, 'sine', 0.005);
    }
  }

  /** a glass ping in the dark: a bell-like note with an out-of-tune partial, long decay */
  private ping(s: number, night: number) {
    const out = this.voice(rnd(-0.9, 0.9), Math.random() * 0.6);
    const hz = pick([1568, 1760, 2093, 2349, 2637, 3136]);
    const loud = 0.012 + 0.02 * night;
    this.note(out, s, hz, hz * 0.995, rnd(1.4, 2.4), loud, 'sine', 0.004);
    this.note(out, s, hz * 2.76, hz * 2.74, 0.7, loud * 0.3, 'sine', 0.004);
  }

  /** a low hoot, twice */
  private hoot(s: number, night: number) {
    const out = this.voice(rnd(-0.7, 0.7), 0.5);
    const hz = rnd(280, 360), loud = 0.03 + 0.03 * night;
    this.note(out, s, hz * 1.04, hz, 0.38, loud, 'sine', 0.08);
    this.note(out, s + 0.6, hz * 1.04, hz * 0.94, 0.5, loud * 0.9, 'sine', 0.08);
  }
}
