// The key map (ROADMAP Phase 6, Feinschliff): every action of the game has one key that the player may change on the
// start screen. Pure: no DOM, no Three.js. Keys are KeyboardEvent.code values, so a key keeps its place on every layout.
//
// A conflict is a key that two actions would both answer in the same situation. The situations are areas: on foot,
// in the ship on the ground or hovering, in flight and in space, and the maps and menus. Two actions conflict only when
// their areas overlap. Actions that share a key on purpose (E for analysing and for getting in, which the game tells
// apart by aim) list each other in `teilt`.

/** the areas the actions work in */
export type Area = 'fuss' | 'schiff' | 'flug' | 'karte';

/** the groups in the settings, in the order they are shown */
export const GROUPS: { id: string; label: string }[] = [
  { id: 'fuss', label: 'Zu Fuß' },
  { id: 'schiff', label: 'Im Schiff' },
  { id: 'flug', label: 'Flug und All' },
  { id: 'karte', label: 'Karten' },
  { id: 'ueberall', label: 'Überall' },
];

export interface ActionData {
  id: string;
  label: string;
  group: string;
  /** the areas in which the action answers its key */
  where: Area[];
  /** the default key (KeyboardEvent.code) */
  key: string;
  /** keys that always answer too (the arrow keys, Enter, the mouse button); the player does not change them */
  fixed?: string[];
  /** actions that share this key on purpose: the game tells them apart by the situation */
  teilt?: string[];
}

const EVERY: Area[] = ['fuss', 'schiff', 'flug', 'karte'];
const WALK_SHIP: Area[] = ['fuss', 'schiff'];
const SHIP: Area[] = ['schiff', 'flug'];
const MOVE: Area[] = ['fuss', 'schiff', 'flug'];

/** every action of the game, with its default key (the same as before the key map, 0.1.47) */
export const ACTIONS: ActionData[] = [
  { id: 'vor', label: 'Vorwärts, Schub, Karte hoch', group: 'fuss', where: ['fuss', 'schiff', 'flug', 'karte'], key: 'KeyW', fixed: ['ArrowUp'] },
  { id: 'zurueck', label: 'Zurück, Schub zurück, Karte runter', group: 'fuss', where: ['fuss', 'schiff', 'flug', 'karte'], key: 'KeyS', fixed: ['ArrowDown'] },
  { id: 'links', label: 'Links drehen, seitwärts links', group: 'fuss', where: MOVE, key: 'KeyA', fixed: ['ArrowLeft'] },
  { id: 'rechts', label: 'Rechts drehen, seitwärts rechts', group: 'fuss', where: MOVE, key: 'KeyD', fixed: ['ArrowRight'] },
  { id: 'rennen', label: 'Rennen', group: 'fuss', where: ['fuss'], key: 'ShiftLeft', fixed: ['ShiftRight'] },
  { id: 'boost', label: 'Boost, im All der Pulsantrieb', group: 'schiff', where: SHIP, key: 'ShiftLeft', fixed: ['ShiftRight'] },
  { id: 'hoch', label: 'Springen, auftauchen, steigen', group: 'fuss', where: MOVE, key: 'Space' },
  { id: 'runter', label: 'Tauchen, sinken', group: 'fuss', where: MOVE, key: 'KeyC' },
  { id: 'einsteigen', label: 'Einsteigen, aussteigen', group: 'fuss', where: WALK_SHIP, key: 'KeyE', teilt: ['analysieren'] },
  { id: 'analysieren', label: 'Analysieren (halten)', group: 'fuss', where: ['fuss'], key: 'KeyE', teilt: ['einsteigen'] },
  { id: 'abbauen', label: 'Abbauen (halten)', group: 'fuss', where: ['fuss'], key: 'KeyB' },
  { id: 'modul', label: 'Modul aufstellen', group: 'fuss', where: ['fuss'], key: 'KeyP' },
  { id: 'ansicht', label: 'Ansicht wechseln, Cockpit', group: 'fuss', where: WALK_SHIP, key: 'KeyV' },
  { id: 'rollen-links', label: 'Rollen links', group: 'schiff', where: ['flug'], key: 'KeyQ' },
  { id: 'rollen-rechts', label: 'Rollen rechts', group: 'schiff', where: ['flug'], key: 'KeyE' },
  { id: 'bremsen', label: 'Bremsen bis zum Stillstand', group: 'schiff', where: SHIP, key: 'KeyX' },
  { id: 'fernrohr', label: 'Fernrohr im Schiff (halten)', group: 'schiff', where: ['schiff', 'flug'], key: 'KeyY' },
  { id: 'landen', label: 'Starten, landen', group: 'schiff', where: ['schiff'], key: 'KeyG' },
  { id: 'automatik', label: 'Landeautomatik', group: 'schiff', where: ['schiff'], key: 'KeyL' },
  { id: 'horizont', label: 'Künstlicher Horizont', group: 'schiff', where: SHIP, key: 'KeyH' },
  { id: 'vorspulen', label: 'Eine Minute vorspulen (gelandet im Schiff)', group: 'schiff', where: ['schiff'], key: 'KeyZ' },
  { id: 'abstimmen-rauf', label: 'Empfänger höher abstimmen', group: 'schiff', where: ['schiff'], key: 'BracketRight' },
  { id: 'abstimmen-runter', label: 'Empfänger tiefer abstimmen', group: 'schiff', where: ['schiff'], key: 'BracketLeft' },
  { id: 'scan', label: 'Scan-Puls', group: 'ueberall', where: EVERY.slice(0, 3), key: 'KeyF' },
  { id: 'foto', label: 'Foto vom Fund', group: 'ueberall', where: EVERY.slice(0, 3), key: 'KeyR' },
  { id: 'notruf', label: 'Notruf (zweimal drücken)', group: 'ueberall', where: EVERY.slice(0, 3), key: 'KeyN' },
  { id: 'ziel', label: 'Ziel wählen', group: 'flug', where: EVERY, key: 'KeyT', fixed: ['Enter', 'Mouse0'] },
  { id: 'karte', label: 'Planeten- oder Systemkarte', group: 'ueberall', where: EVERY, key: 'KeyM' },
  { id: 'system', label: 'Systemkarte von überall', group: 'ueberall', where: EVERY, key: 'KeyO' },
  { id: 'kodex', label: 'Codex', group: 'ueberall', where: EVERY, key: 'Tab' },
  { id: 'inventar', label: 'Inventar', group: 'ueberall', where: EVERY, key: 'KeyK' },
  { id: 'station', label: 'Forschungsstation (im Schiff)', group: 'ueberall', where: EVERY, key: 'KeyI' },
];

/** keys the game and the browser keep for themselves: no action can take them */
export const RESERVED = ['Escape', 'F2', 'F5', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'ContextMenu'];

/** whether a code may become an action's key (keyboard only; mouse buttons and the arrows are fixed) */
export function bindable(code: string): boolean {
  if (!code || RESERVED.includes(code)) return false;
  return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Shift(Left|Right)|Space|Tab|Enter|Backspace|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Minus|Equal|Backquote|F([3-9]|10))$/.test(code);
}

/** the label of a key on screen, in German */
export function keyName(code: string): string {
  const names: Record<string, string> = {
    Space: 'Leertaste', Tab: 'Tab', Enter: 'Enter', Backspace: '⌫', Escape: 'Esc',
    ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Strg', ControlRight: 'Strg', AltLeft: 'Alt', AltRight: 'Alt',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\',
    Minus: '-', Equal: '=', Backquote: '`', Mouse0: 'Linke Maustaste',
  };
  if (names[code]) return names[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return `Ziffernblock ${code.slice(6)}`;
  return code;
}

export type Check = { ok: true } | { ok: false; reason: 'reserved' } | { ok: false; reason: 'belegt'; with: ActionData[] };

/** the action with this id */
export const actionOf = (id: string): ActionData | undefined => ACTIONS.find((a) => a.id === id);

/** the keys of an action: its own key first, then the fixed ones */
export function codesOfAction(a: ActionData, key: string): string[] {
  return [key, ...(a.fixed ?? [])];
}

/** whether two actions can be answered in the same situation */
export function overlaps(a: ActionData, b: ActionData): boolean {
  return a.where.some((w) => b.where.includes(w));
}

/**
 * the key map: the defaults, with the player's own keys over them. The keys of the actions are kept in `keys`; a
 * key that is not bindable is refused when it is set, and an unknown action id is ignored.
 */
export class Keymap {
  private keys = new Map<string, string>();

  constructor(overrides: Partial<Record<string, string>> = {}) {
    for (const a of ACTIONS) this.keys.set(a.id, a.key);
    for (const [id, code] of Object.entries(overrides)) {
      if (actionOf(id) && code && bindable(code)) this.keys.set(id, code);
    }
  }

  /** the key the player has for the action */
  key(id: string): string {
    return this.keys.get(id) ?? actionOf(id)?.key ?? '';
  }

  /** every code that answers the action: its key and the fixed ones */
  codes(id: string): string[] {
    const a = actionOf(id);
    return a ? codesOfAction(a, this.key(id)) : [];
  }

  /**
   * what a new key for the action would clash with: the other actions that answer the same key in an overlapping
   * area, the fixed keys included. Shared keys (teilt) are no clash. Pure: nothing is changed.
   */
  check(id: string, code: string): Check {
    const me = actionOf(id);
    if (!me || !bindable(code)) return { ok: false, reason: 'reserved' };
    const clash: ActionData[] = [];
    for (const other of ACTIONS) {
      if (other.id === id || !overlaps(me, other)) continue;
      if (me.teilt?.includes(other.id) || other.teilt?.includes(me.id)) continue;
      if (codesOfAction(other, this.key(other.id)).includes(code)) clash.push(other);
    }
    return clash.length ? { ok: false, reason: 'belegt', with: clash } : { ok: true };
  }

  /** sets the key of an action; a clash is refused unless `swap` takes the key of the other action into its place */
  set(id: string, code: string, swap = false): Check {
    const c = this.check(id, code);
    if (c.ok) {
      this.keys.set(id, code);
      return c;
    }
    if (c.reason === 'belegt' && swap && c.with.length === 1) {
      const other = c.with[0];
      const old = this.key(id);
      this.keys.set(other.id, old);
      this.keys.set(id, code);
      return { ok: true };
    }
    return c;
  }

  /** back to the default key of one action, or of all of them */
  reset(id?: string) {
    for (const a of ACTIONS) if (!id || a.id === id) this.keys.set(a.id, a.key);
  }

  /** the keys that differ from the defaults, for saving */
  changed(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const a of ACTIONS) if (this.key(a.id) !== a.key) out[a.id] = this.key(a.id);
    return out;
  }
}
