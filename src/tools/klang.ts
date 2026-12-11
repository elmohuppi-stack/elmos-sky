// The listening mockup (ROADMAP phase 3): Mira's soundscape, footsteps and the ship's engines, each in a few
// styles, with controls for the time of day, the place, the ground and the thrust. Not part of the game's build.
//
//   npm run dev, then /klang.html   (?amb=A|B&ort=wiese|wald|savanne|kueste|gipfel&uhr=7&schritt=heute|A|B&boden=grass|sand|rock|snow|suit&schiff=A|B|C)
//
// window.klang.measure() renders each style offline and returns its loudness, for balancing (scripts/klang.mjs).
import { Ambience, type AmbienceFrame, type AmbienceStyle } from '../audio/ambience';
import { Engine, type EngineStyle } from '../audio/engine';
import { Music } from '../audio/music';
import { Steps, type StepStyle, type Surface } from '../audio/steps';

type Place = 'wiese' | 'wald' | 'savanne' | 'kueste' | 'gipfel';
const PLACES: Record<Place, Pick<AmbienceFrame, 'near' | 'coast' | 'lush' | 'dry'>> = {
  wiese: { near: 1, coast: 0, lush: 0.25, dry: 0.1 },
  wald: { near: 1, coast: 0, lush: 1, dry: 0 },
  savanne: { near: 1, coast: 0, lush: 0, dry: 1 },
  kueste: { near: 1, coast: 1, lush: 0.1, dry: 0.2 },
  gipfel: { near: 0.3, coast: 0, lush: 0, dry: 0.1 },
};

const q = new URLSearchParams(location.search);
const oneOf = <T extends string>(v: string | null, xs: readonly T[], def: T) => (xs.includes(v as T) ? (v as T) : def);
const state = {
  amb: { on: true, style: oneOf(q.get('amb'), ['A', 'B'] as const, 'A') as AmbienceStyle, place: oneOf(q.get('ort'), ['wiese', 'wald', 'savanne', 'kueste', 'gipfel'] as const, 'wiese') as Place, hour: +(q.get('uhr') ?? 9), inShip: false },
  steps: { on: true, style: oneOf(q.get('schritt'), ['heute', 'A', 'B'] as const, 'A') as StepStyle, surface: oneOf(q.get('boden'), ['grass', 'sand', 'rock', 'snow', 'suit'] as const, 'grass') as Surface, gait: 'stehen' as 'stehen' | 'gehen' | 'rennen' },
  ship: { on: true, style: oneOf(q.get('schiff'), ['A', 'B', 'C'] as const, 'A') as EngineStyle, thrust: 0, hover: true, inside: true, air: 1 },
  music: false,
};

/** daylight from the hour: sunrise about 6, sunset about 18, a short dusk */
const daylight = (h: number) => {
  const e = Math.sin(((h - 6) / 24) * Math.PI * 2);
  const x = Math.min(1, Math.max(0, (e + 0.08) / 0.3));
  return x * x * (3 - 2 * x);
};

function makeNoise(ctx: BaseAudioContext) {
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noise;
}

// ---- live audio

let ctx: AudioContext | null = null;
let ambience: Ambience, steps: Steps, engine: Engine, music: Music;
let ambBus: GainNode, stepBus: GainNode, shipBus: GainNode, musicBus: GainNode, analyser: AnalyserNode;

function start() {
  if (ctx) {
    void (ctx.state === 'running' ? ctx.suspend() : ctx.resume());
    return;
  }
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const master = ctx.createGain();
  master.gain.value = 0.8;
  analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  master.connect(analyser).connect(ctx.destination);
  const bus = () => {
    const g = ctx!.createGain();
    g.connect(master);
    return g;
  };
  ambBus = bus();
  stepBus = bus();
  shipBus = bus();
  musicBus = bus();
  const noise = makeNoise(ctx);
  ambience = new Ambience(ctx, ambBus, noise, state.amb.style);
  steps = new Steps(ctx, stepBus, noise, state.steps.style);
  engine = new Engine(ctx, shipBus, noise, state.ship.style);
  music = new Music(ctx, musicBus);
  (window as any).klang.noise = noise;
  applyMutes();
  requestAnimationFrame(frame);
}

function applyMutes() {
  if (!ctx) return;
  const t = ctx.currentTime;
  ambBus.gain.setTargetAtTime(state.amb.on ? 1 : 0, t, 0.1);
  stepBus.gain.setTargetAtTime(state.steps.on ? 1 : 0, t, 0.05);
  shipBus.gain.setTargetAtTime(state.ship.on ? 1 : 0, t, 0.1);
  music.setVolume(state.music ? 1 : 0);
  if (state.music) music.start();
  else music.stop();
}

let nextStep = 0;
let sweep: { t0: number } | null = null;
const level = new Float32Array(1024);

function frame() {
  requestAnimationFrame(frame);
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const s = state;
  // the place, the hour, the ship
  ambience.update({ air: 1, day: daylight(s.amb.hour), ...PLACES[s.amb.place], inShip: s.amb.inShip });
  // a lift-off: thrust up while hovering, hold, then over to flight and calm down
  if (sweep) {
    const a = t - sweep.t0;
    const thrust = a < 3 ? a / 3 * 0.9 : a < 5 ? 0.9 : a < 7 ? 0.9 - (a - 5) / 2 * 0.45 : a < 11 ? 0.45 : a < 13 ? 0.45 * (1 - (a - 11) / 2) : 0;
    s.ship.hover = a < 5;
    s.ship.thrust = thrust;
    if (a >= 13) sweep = null;
    syncShip();
  }
  const carry = s.ship.inside ? 0.35 + 0.65 * s.ship.air : s.ship.air * 0.6;
  engine.update({ engine: s.ship.thrust, hover: s.ship.hover, carry });
  // steps: 1.6 m a step walking (4 m/s), 2.2 m running (7 m/s)
  if (s.steps.gait !== 'stehen') {
    if (nextStep < t) nextStep = t + 0.05;
    while (nextStep < t + 0.1) {
      steps.step(s.steps.surface, s.steps.surface === 'suit' ? 0 : 1, s.steps.gait === 'rennen', nextStep);
      nextStep += (s.steps.gait === 'rennen' ? 0.31 : 0.4) * (0.96 + Math.random() * 0.08);
    }
  }
  analyser.getFloatTimeDomainData(level);
  let sum = 0;
  for (const v of level) sum += v * v;
  const rms = Math.sqrt(sum / level.length);
  meter.style.width = `${Math.min(100, (rms / 0.25) * 100)}%`;
}

// ---- controls

const panels = document.getElementById('panels')!;
const startBtn = document.getElementById('start')!;
startBtn.addEventListener('click', () => {
  start();
  setTimeout(() => {
    const on = ctx?.state === 'running';
    startBtn.textContent = on ? 'Ton aus' : 'Ton an';
    startBtn.classList.toggle('on', on);
  }, 50);
});

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) (e as unknown as Record<string, string>)[k] = v;
  e.append(...kids);
  return e;
}

function seg<T extends string>(options: [T, string, string?][], get: () => T, set: (v: T) => void) {
  const box = el('div', { className: 'seg' });
  const paint = () => box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === get()));
  for (const [v, label, hint] of options) {
    const b = el('button', {}, label);
    if (hint) b.append(el('i', {}, hint));
    b.dataset.v = v;
    b.addEventListener('click', () => {
      set(v);
      paint();
    });
    box.append(b);
  }
  paint();
  return Object.assign(box, { paint });
}

function slider(min: number, max: number, step: number, get: () => number, set: (v: number) => void, show: (v: number) => string) {
  const input = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(get()) });
  const out = el('output', {}, show(get()));
  input.addEventListener('input', () => {
    set(+input.value);
    out.textContent = show(+input.value);
  });
  const box = el('div', { className: 'slider' }, input, out);
  return Object.assign(box, {
    sync: () => {
      input.value = String(get());
      out.textContent = show(get());
    },
  });
}

const row = (label: string, ctl: Node) => el('div', { className: 'row' }, el('span', {}, label), ctl);

function panel(title: string, text: string, on: () => boolean, toggle: () => void, ...rows: Node[]) {
  const mute = el('button', { className: 'mute' });
  const paint = () => {
    mute.textContent = on() ? 'an' : 'aus';
    mute.classList.toggle('on', on());
  };
  mute.addEventListener('click', () => {
    toggle();
    paint();
    applyMutes();
  });
  paint();
  panels.append(el('section', {}, el('h2', {}, title, mute), el('p', {}, text), ...rows));
}

const hh = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;

panel(
  'Klangfläche',
  'Wind in Böen, Blätter im Wald, Brandung an der Küste und Leben, das sich mit der Tageszeit ändert. Hoch oben bleibt nur der Wind, im Schiff klingt alles gedämpft.',
  () => state.amb.on,
  () => (state.amb.on = !state.amb.on),
  row('Variante', seg([['A', 'A vertraut', 'Vögel, Zikaden, Grillen'], ['B', 'B fremd', 'Triller, Summen, Glas']], () => state.amb.style, (v) => {
    state.amb.style = v;
    ambience?.setStyle(v);
  })),
  row('Ort', seg([['wiese', 'Wiese'], ['wald', 'Wald'], ['savanne', 'Savanne'], ['kueste', 'Küste'], ['gipfel', 'Gipfel']], () => state.amb.place, (v) => (state.amb.place = v))),
  row('Uhrzeit', slider(0, 24, 0.25, () => state.amb.hour, (v) => (state.amb.hour = v), (v) => `${hh(v)} ${daylight(v) > 0.5 ? '☀' : '☾'}`)),
  row('Hörer', seg([['aus', 'draußen'], ['ein', 'im Schiff']], () => (state.amb.inShip ? 'ein' : 'aus'), (v) => (state.amb.inShip = v === 'ein'))),
  row('Musik', seg([['aus', 'aus'], ['an', 'dazu']], () => (state.music ? 'an' : 'aus'), (v) => {
    state.music = v === 'an';
    applyMutes();
  })),
);

panel(
  'Schritte',
  'Jeder Boden klingt anders. Auf Pip gibt es keine Luft: Man hört nur, was durch Stiefel und Anzug kommt.',
  () => state.steps.on,
  () => (state.steps.on = !state.steps.on),
  row('Variante', seg([['heute', 'heute', '0.1.19'], ['A', 'A weich'], ['B', 'B deutlich']], () => state.steps.style, (v) => {
    state.steps.style = v;
    if (steps) steps.style = v;
  })),
  row('Boden', seg([['grass', 'Gras'], ['sand', 'Sand'], ['rock', 'Fels'], ['snow', 'Schnee'], ['suit', 'Pip', 'ohne Luft']], () => state.steps.surface, (v) => (state.steps.surface = v))),
  row('Gang', seg([['stehen', 'stehen'], ['gehen', 'gehen'], ['rennen', 'rennen']], () => state.steps.gait, (v) => (state.steps.gait = v))),
  row('', el('div', {}, (() => {
    const b = el('button', { className: 'act' }, 'ein Schritt');
    b.addEventListener('click', () => steps?.step(state.steps.surface, state.steps.surface === 'suit' ? 0 : 1, false));
    return b;
  })())),
);

const thrustSlider = slider(0, 1, 0.01, () => state.ship.thrust, (v) => (state.ship.thrust = v), (v) => `${Math.round(v * 100)} %`);
const modeSeg = seg([['schweben', 'schweben'], ['fliegen', 'fliegen']], () => (state.ship.hover ? 'schweben' : 'fliegen'), (v) => (state.ship.hover = v === 'schweben'));
function syncShip() {
  thrustSlider.sync();
  modeSeg.paint();
}
panel(
  'Schiff',
  'Die Triebwerke mit wenig und viel Schub, beim Schweben und im Flug. Draußen trägt nur die Luft den Klang, im All hört man drinnen nur noch den Rumpf.',
  () => state.ship.on,
  () => (state.ship.on = !state.ship.on),
  row('Variante', seg([['A', 'A heute', '0.1.19'], ['B', 'B Summen'], ['C', 'C Düse']], () => state.ship.style, (v) => {
    state.ship.style = v;
    if (ctx) {
      engine.dispose();
      engine = new Engine(ctx, shipBus, (window as any).klang.noise, v);
    }
  })),
  row('Schub', thrustSlider),
  row('Antrieb', modeSeg),
  row('Hörer', seg([['drinnen', 'im Schiff'], ['draussen', 'daneben']], () => (state.ship.inside ? 'drinnen' : 'draussen'), (v) => (state.ship.inside = v === 'drinnen'))),
  row('Luft', slider(0, 1, 0.01, () => state.ship.air, (v) => (state.ship.air = v), (v) => (v < 0.02 ? 'All' : `${Math.round(v * 100)} %`))),
  row('', el('div', {}, (() => {
    const b = el('button', { className: 'act' }, 'Abheben vorspielen');
    b.addEventListener('click', () => {
      if (!ctx) start();
      sweep = { t0: ctx!.currentTime };
    });
    return b;
  })())),
);

const meter = el('div');
panels.append(el('section', {}, el('h2', {}, 'Pegel'), el('p', {}, 'Lautstärke der ganzen Mischung.'), el('div', { className: 'meter' }, meter)));

// ---- offline loudness, for balancing the styles against each other

interface Spec {
  what: 'amb' | 'step' | 'ship';
  style: string;
  place?: Place;
  hour?: number;
  inShip?: boolean;
  surface?: Surface;
  thrust?: number;
  hover?: boolean;
  seconds?: number;
}

async function measure(spec: Spec) {
  const sr = 22050, seconds = spec.seconds ?? 8;
  const off = new OfflineAudioContext(2, sr * seconds, sr);
  const noise = makeNoise(off);
  const out = off.createGain();
  out.gain.value = 0.8;
  out.connect(off.destination);
  const amb = spec.what === 'amb' ? new Ambience(off, out, noise, spec.style as AmbienceStyle) : null;
  const eng = spec.what === 'ship' ? new Engine(off, out, noise, spec.style as EngineStyle) : null;
  const st = spec.what === 'step' ? new Steps(off, out, noise, spec.style as StepStyle) : null;
  const dt = 1 / 30;
  for (let t = dt; t < seconds; t += dt) {
    void off.suspend(t).then(() => {
      if (amb) amb.update({ air: 1, day: daylight(spec.hour ?? 9), ...PLACES[spec.place ?? 'wiese'], inShip: !!spec.inShip });
      if (eng) eng.update({ engine: spec.thrust ?? 0.6, hover: spec.hover ?? false, carry: 1 });
      void off.resume();
    });
  }
  if (st) for (let t = 0.1; t < seconds - 0.3; t += 0.4) st.step(spec.surface ?? 'grass', spec.surface === 'suit' ? 0 : 1, false, t);
  const buf = await off.startRendering();
  const d = buf.getChannelData(0), e = buf.getChannelData(1);
  let sum = 0, peak = 0, nan = 0, peakAt = 0;
  for (let i = 0; i < d.length; i++) {
    const v = (d[i] + e[i]) / 2;
    if (!Number.isFinite(v)) nan++;
    else {
      sum += v * v;
      const a = Math.max(Math.abs(d[i]), Math.abs(e[i]));
      if (a > peak) {
        peak = a;
        peakAt = i / sr;
      }
    }
  }
  return { rms: Math.sqrt(sum / d.length), peak, peakAt, nan };
}

(window as any).klang = { state, measure };
document.body.dataset.ready = '1';
