// Player settings that stay in the browser, set on the start screen (which is also the pause screen): sounds and
// music with their volumes, the frame rate shown, the artificial horizon, the size of Mira. Small and synchronous,
// so localStorage is fine here; the save game goes to IndexedDB (TECHNICAL_ARCHITECTURE, section 7).
import { MIRA } from './data/planets/mira';
import { ACTIONS } from './core/keys';
import { MODI, type Modus } from './data/modus';

export interface Settings {
  /** the way to play (start screen): Gestrandet or Freiflug (data/modus.ts) */
  modus: Modus;
  sound: boolean;
  music: boolean;
  /** 0..1; 1 is the loudness the sounds were made for */
  soundVolume: number;
  musicVolume: number;
  /** the artificial horizon in the ship (H) */
  horizon: boolean;
  /** frames per second in a corner */
  fps: boolean;
  /** radius of Mira, m: one of RADII (trying out the scale, OPEN_QUESTIONS 13) */
  radius: number;
  /** the picture's cost (Phase 6): sharpness of the image and size of the shadow map */
  graphics: Graphics;
  /** the player's own keys, only where they differ from the defaults (core/keys.ts): action id to key code */
  keys: Partial<Record<string, string>>;
}

/** the graphics levels: how many pixels the picture has and how sharp the sun's shadow is */
export type Graphics = 'hoch' | 'mittel' | 'niedrig';
export const GRAPHICS: Record<Graphics, { label: string; pixels: number; shadow: number }> = {
  hoch: { label: 'Hoch', pixels: 1.5, shadow: 4096 },
  mittel: { label: 'Mittel', pixels: 1, shadow: 2048 },
  niedrig: { label: 'Niedrig', pixels: 0.75, shadow: 1024 },
};

/** the sizes of Mira one can choose, m */
export const RADII = [2500, 5000, 10000, 20000];

const KEY = 'frontier.settings.v1';
const DEFAULTS: Settings = { modus: 'gestrandet', sound: true, music: true, soundVolume: 1, musicVolume: 1, horizon: true, fps: false, radius: MIRA.radius, graphics: 'hoch', keys: {} };

export function loadSettings(): Settings {
  const s: Settings = { ...DEFAULTS, keys: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    for (const k of ['sound', 'music', 'horizon', 'fps'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
    for (const k of ['soundVolume', 'musicVolume'] as const) {
      const v = raw[k];
      if (typeof v === 'number' && v >= 0 && v <= 1) s[k] = v;
    }
    if (typeof raw.modus === 'string' && raw.modus in MODI) s.modus = raw.modus as Modus;
    if (typeof raw.radius === 'number' && RADII.includes(raw.radius)) s.radius = raw.radius;
    if (typeof raw.graphics === 'string' && raw.graphics in GRAPHICS) s.graphics = raw.graphics as Graphics;
    // the keys are checked when the key map takes them (core/keys.ts); only the shape is checked here
    if (raw.keys && typeof raw.keys === 'object') {
      for (const a of ACTIONS) {
        const code = (raw.keys as Record<string, unknown>)[a.id];
        if (typeof code === 'string') s.keys[a.id] = code;
      }
    }
  } catch {
    // unreadable: the defaults
  }
  return s;
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private mode or full storage: the settings last until the page is closed
  }
}
