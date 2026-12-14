import { describe, expect, it } from 'vitest';
import { ACTIONS, Keymap, bindable, keyName } from './keys';

describe('the default keys', () => {
  it('no two actions answer the same key in the same area (defaults are free of clashes)', () => {
    const km = new Keymap();
    for (const a of ACTIONS) {
      const check = km.check(a.id, a.key);
      expect(check.ok, `${a.id} clashes with its own key`).toBe(true);
    }
  });

  it('every action id is unique', () => {
    const ids = ACTIONS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('rebinding with a conflict check', () => {
  it('a free key is set at once', () => {
    const km = new Keymap();
    expect(km.set('hoch', 'KeyJ')).toEqual({ ok: true });
    expect(km.key('hoch')).toBe('KeyJ');
  });

  it('a key that another action answers in an overlapping area is refused, and names the other action', () => {
    const km = new Keymap();
    const c = km.check('hoch', 'KeyW');
    expect(c.ok).toBe(false);
    if (!c.ok && c.reason === 'belegt') expect(c.with.map((a) => a.id)).toEqual(['vor']);
    expect(km.key('hoch')).toBe('Space');
  });

  it('a key of another area does not clash: E is used for getting in and for rolling', () => {
    const km = new Keymap();
    // rollen-rechts (in flight) and einsteigen (on foot and in the ship) never answer in the same area
    expect(km.check('rollen-rechts', 'KeyE').ok).toBe(true);
  });

  it('actions that share a key on purpose (analysieren and einsteigen) are no clash', () => {
    const km = new Keymap();
    expect(km.check('analysieren', 'KeyE').ok).toBe(true);
  });

  it('a fixed key of another action clashes too: the arrow keys stay with W A S D', () => {
    const km = new Keymap();
    const c = km.check('scan', 'ArrowUp');
    expect(c.ok).toBe(false);
  });

  it('swapping puts the other action on the old key', () => {
    const km = new Keymap();
    expect(km.set('hoch', 'KeyW', true)).toEqual({ ok: true });
    expect(km.key('hoch')).toBe('KeyW');
    expect(km.key('vor')).toBe('Space');
  });

  it('reserved keys are never taken', () => {
    const km = new Keymap();
    expect(km.check('scan', 'Escape')).toEqual({ ok: false, reason: 'reserved' });
    expect(km.check('scan', 'F2')).toEqual({ ok: false, reason: 'reserved' });
    expect(km.check('scan', 'MetaLeft')).toEqual({ ok: false, reason: 'reserved' });
    expect(bindable('Mouse0')).toBe(false);
  });

  it('reset brings back the default, one or all', () => {
    const km = new Keymap();
    km.set('scan', 'KeyJ');
    km.reset('scan');
    expect(km.key('scan')).toBe('KeyF');
    km.set('scan', 'KeyJ');
    km.reset();
    expect(km.key('scan')).toBe('KeyF');
    expect(km.changed()).toEqual({});
  });
});

describe('saved keys', () => {
  it('only the changed keys are kept, and unknown or unbindable ones are dropped on load', () => {
    const km = new Keymap({ scan: 'KeyJ', nichts: 'KeyX', foto: 'Escape', notruf: 'Mouse0' });
    expect(km.key('scan')).toBe('KeyJ');
    expect(km.key('foto')).toBe('KeyR');
    expect(km.key('notruf')).toBe('KeyN');
    expect(km.changed()).toEqual({ scan: 'KeyJ' });
  });
});

describe('key names on screen', () => {
  it('reads the codes as the player sees them', () => {
    expect(keyName('KeyW')).toBe('W');
    expect(keyName('Space')).toBe('Leertaste');
    expect(keyName('ShiftLeft')).toBe('Shift');
    expect(keyName('ArrowUp')).toBe('↑');
    expect(keyName('Digit5')).toBe('5');
  });
});
