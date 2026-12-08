// Player settings that stay in the browser: sounds and music on or off, the artificial horizon shown. Small and synchronous, so
// localStorage is fine here; the save game goes to IndexedDB (TECHNICAL_ARCHITECTURE, section 7).

export interface Settings {
  sound: boolean;
  music: boolean;
  /** the artificial horizon in the ship (H) */
  horizon: boolean;
}

const KEY = 'frontier.settings.v1';
const DEFAULTS: Settings = { sound: true, music: true, horizon: true };

export function loadSettings(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      sound: typeof raw.sound === 'boolean' ? raw.sound : DEFAULTS.sound,
      music: typeof raw.music === 'boolean' ? raw.music : DEFAULTS.music,
      horizon: typeof raw.horizon === 'boolean' ? raw.horizon : DEFAULTS.horizon,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private mode or full storage: the settings last until the page is closed
  }
}
