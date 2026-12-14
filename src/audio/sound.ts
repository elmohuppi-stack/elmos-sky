// Sounds, synthesised with Web Audio (no files, nothing from other servers): the ship's engines (engine.ts),
// Mira's soundscape (ambience.ts), footsteps on each ground (steps.ts), wind, thumps and short tones for
// messages, plus the music (music.ts). Sounds that need air fade out with the atmosphere; in space only the
// engines are heard, softly, through the hull (GDD, section 11). After Oliversum's sound (src/audio/sound.ts),
// simplified. Starts only after a click (browser rule).
import type { Scenery } from '../data/types';
import { Ambience, type AmbienceStyle } from './ambience';
import { Engine, type EngineStyle } from './engine';
import { Music } from './music';
import { Steps, type StepStyle, type Surface } from './steps';

/** the styles chosen in the listening mockup (klang.html) */
const STYLE: { ambience: AmbienceStyle; steps: StepStyle; engine: EngineStyle } = { ambience: 'A', steps: 'A', engine: 'B' };

export interface SoundFrame {
  /** engines 0..1, and whether they point down (hovering) or back (flying) */
  engine: number;
  hover: boolean;
  /** speed through the air, m/s */
  airSpeed: number;
  /** how much air there is around the camera, 0 (space) .. 1 (ground) */
  air: number;
  /** in the ship (the engines are near) */
  inShip: boolean;
  /** under the sea, 0..1: everything is heard through the water, muffled (Phase 5b) */
  submerged: number;
  /** for the soundscape: daylight 0..1, nearness to the ground 0..1, and sea, forest and savanna around 0..1 */
  day: number;
  near: number;
  coast: number;
  lush: number;
  dry: number;
  /** on a planet of its own (Dorn, Esse, Glas): its soundscape instead of Mira's (ambience.ts) */
  scenery?: Scenery;
}

export type Tone = 'info' | 'warn' | 'land' | 'found' | 'insight';

export class Sound {
  private ctx: AudioContext | null = null;
  private sfx!: GainNode;
  private musicBus!: GainNode;
  private noise!: AudioBuffer;
  private engine!: Engine;
  private ambience!: Ambience;
  private steps!: Steps;
  private wind!: { gain: GainNode; filter: BiquadFilterNode };
  /** over everything: it closes under the sea (SoundFrame.submerged) */
  private muffle!: BiquadFilterNode;
  private music: Music | null = null;
  private soundOn = true;
  private musicOn = true;
  private soundVolume = 1;
  private musicVolume = 1;

  /** must run from a user gesture (a click) */
  init() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC({ latencyHint: 'interactive' }));
    const master = ctx.createGain();
    master.gain.value = 0.8;
    this.muffle = ctx.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 20000;
    this.muffle.Q.value = 0.7;
    master.connect(this.muffle).connect(ctx.destination);
    this.sfx = ctx.createGain();
    this.sfx.connect(master);
    this.musicBus = ctx.createGain();
    this.musicBus.connect(master);

    // two seconds of white noise, shared by all noisy sounds
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const loop = (type: BiquadFilterType, freq: number, q = 0.7) => {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      src.loop = true;
      src.playbackRate.value = 0.7 + Math.random() * 0.6;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.sfx);
      src.start();
      return { gain, filter };
    };
    this.engine = new Engine(ctx, this.sfx, this.noise, STYLE.engine);
    this.ambience = new Ambience(ctx, this.sfx, this.noise, STYLE.ambience);
    this.steps = new Steps(ctx, this.sfx, this.noise, STYLE.steps);
    // the wind of moving fast through the air
    this.wind = loop('bandpass', 400, 0.6);

    this.music = new Music(ctx, this.musicBus);
    this.apply();
  }

  /** on or off, and volumes 0..1 (1 is the loudness the sounds were made for) */
  configure(sound: boolean, music: boolean, soundVolume = 1, musicVolume = 1) {
    this.soundOn = sound;
    this.musicOn = music;
    this.soundVolume = soundVolume;
    this.musicVolume = musicVolume;
    this.apply();
  }

  private apply() {
    if (!this.ctx) return;
    // squared: the ear hears loudness roughly logarithmically, so a straight line would do little in the upper half
    this.sfx.gain.setTargetAtTime(this.soundOn ? this.soundVolume ** 2 : 0, this.ctx.currentTime, 0.05);
    this.music?.setVolume(this.musicOn ? this.musicVolume ** 2 : 0);
    if (this.musicOn) this.music?.start();
    else this.music?.stop();
  }

  /** pause or resume everything */
  setPaused(paused: boolean) {
    if (!this.ctx) return;
    void (paused ? this.ctx.suspend() : this.ctx.resume());
  }

  /** every frame */
  update(f: SoundFrame) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // under the water the high sounds go: the filter closes from 20 kHz to about 800 Hz
    this.muffle.frequency.setTargetAtTime(20000 - (20000 - 800) * f.submerged, t, 0.25);
    // in the ship the engines are near; outside they are heard through the air only
    const carry = f.inShip ? 0.35 + 0.65 * f.air : f.air * 0.6;
    this.engine.update({ engine: f.engine, hover: f.hover, carry });
    this.ambience.setWorld(f.scenery);
    this.ambience.update({ air: f.air, day: f.day, near: f.near, coast: f.coast, lush: f.lush, dry: f.dry, inShip: f.inShip });
    // wind needs air
    const w = Math.min(1, f.airSpeed / 60);
    this.wind.gain.gain.setTargetAtTime(w * w * 0.35 * f.air, t, 0.2);
    this.wind.filter.frequency.setTargetAtTime(250 + f.airSpeed * 12, t, 0.2);
  }

  /** a short burst of filtered noise with a low thump: steps, bumps, touchdown */
  thump(strength: number, bright = 600) {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime, s = Math.min(1, strength);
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
    src.connect(f).connect(g).connect(this.sfx);
    src.start(t, Math.random());
    src.stop(t + 0.6);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(90 + s * 40, t);
    o.frequency.exponentialRampToValueAtTime(35, t + 0.25);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.04 + s * 0.5, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(og).connect(this.sfx);
    o.start(t);
    o.stop(t + 0.35);
  }

  /** the ship breaking up: a crack, a long rumbling roar that sinks, a deep boom */
  explode(air: number) {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    // in space only the part through the hull is heard
    const loud = 0.25 + 0.75 * air;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.playbackRate.value = 0.5;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(4000, t);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.4);
    f.frequency.exponentialRampToValueAtTime(70, t + 3.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * loud, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.35 * loud, t + 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    src.connect(f).connect(g).connect(this.sfx);
    src.start(t);
    src.stop(t + 4.1);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(24, t + 1.2);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.8 * loud, t + 0.02);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(og).connect(this.sfx);
    o.start(t);
    o.stop(t + 1.6);
    // a few late cracks, pieces landing
    for (let i = 0; i < 4; i++) setTimeout(() => this.thump(0.25 + Math.random() * 0.3, 1200), 500 + i * 350 + Math.random() * 300);
  }

  /** a springy jump: a quick rising boing with a little wobble */
  hop() {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(230, t);
    o.frequency.exponentialRampToValueAtTime(720, t + 0.2);
    o.frequency.exponentialRampToValueAtTime(560, t + 0.32);
    const wob = ctx.createOscillator(), wobGain = ctx.createGain();
    wob.frequency.value = 22;
    wobGain.gain.value = 30;
    wob.connect(wobGain).connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g).connect(this.sfx);
    o.start(t);
    wob.start(t);
    o.stop(t + 0.36);
    wob.stop(t + 0.36);
  }

  /** the canopy: a soft hiss of air and a small click at the end */
  hiss(opening: boolean) {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.9;
    f.frequency.setValueAtTime(opening ? 1800 : 3200, t);
    f.frequency.exponentialRampToValueAtTime(opening ? 3600 : 1500, t + 0.35);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    src.connect(f).connect(g).connect(this.sfx);
    src.start(t, Math.random());
    src.stop(t + 0.45);
    setTimeout(() => this.thump(0.08, 2500), 420);
  }

  /** one footstep on the ground under the feet (steps.ts); on Pip, without air, the knock through the suit */
  step(surface: Surface, air: number, run: boolean) {
    if (!this.ctx || !this.soundOn) return;
    this.steps.step(surface, air, run);
  }

  /** the scan pulse going out: a soft deep swell and a rush of air that rises with the ring */
  pulse() {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(75, t + 0.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + 1.15);
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(2600, t + 1.2);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(0.05, t + 0.1);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    src.connect(f).connect(ng).connect(this.sfx);
    src.start(t, Math.random());
    src.stop(t + 1.25);
  }

  /** a find answering the pulse: notes (Hz) that ring and fade; loud 0..1, decay seconds */
  chime(notes: number[], loud: number, decay = 1.2) {
    if (!this.ctx || !this.soundOn || loud <= 0.01) return;
    const ctx = this.ctx, t = ctx.currentTime;
    notes.forEach((hz, i) => {
      for (const [mul, part] of [[1, 1], [2.01, 0.25]]) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = hz * mul;
        const g = ctx.createGain();
        const s = t + i * 0.04;
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime((0.1 * loud * part) / Math.sqrt(notes.length), s + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, s + decay * (mul > 1 ? 0.5 : 1));
        o.connect(g).connect(this.sfx);
        o.start(s);
        o.stop(s + decay + 0.05);
      }
    });
  }

  /** analysing: a soft tick that rises as it gets on (progress 0..1) */
  tick(progress: number) {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 520 + progress * 700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.04, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + 0.08);
  }

  /** short tones for messages */
  tone(kind: Tone) {
    if (!this.ctx || !this.soundOn) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const notes = { info: [988, 1319], land: [659, 880, 1319], warn: [494, 370], found: [784, 1175, 1568], insight: [523, 659, 784, 1047, 1319] }[kind];
    const gap = kind === 'insight' ? 0.13 : 0.1, hold = kind === 'insight' ? 0.7 : 0.18;
    notes.forEach((hz, i) => {
      const o = ctx.createOscillator();
      o.type = kind === 'warn' ? 'triangle' : 'sine';
      o.frequency.value = hz;
      const g = ctx.createGain();
      const s = t + i * gap;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.08, s + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, s + hold);
      o.connect(g).connect(this.sfx);
      o.start(s);
      o.stop(s + hold + 0.02);
    });
  }
}
