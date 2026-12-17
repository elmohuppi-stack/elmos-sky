import { describe, expect, it } from 'vitest';
import { nextTab } from './menu';

const all = () => true;

describe('the menu tabs', () => {
  it('steps to the neighbouring tab, left and right', () => {
    expect(nextTab('codex', 1, all)).toBe('planet');
    expect(nextTab('planet', 1, all)).toBe('system');
    expect(nextTab('system', -1, all)).toBe('planet');
  });

  it('wraps round at both ends', () => {
    expect(nextTab('spiel', 1, all)).toBe('codex');
    expect(nextTab('codex', -1, all)).toBe('spiel');
    expect(nextTab('inventar', 1, all)).toBe('forschung');
    expect(nextTab('forschung', 1, all)).toBe('hilfe');
  });

  it('skips the tabs that are not available (the planet map in space)', () => {
    const noPlanet = (t: string) => t !== 'planet';
    expect(nextTab('codex', 1, noPlanet)).toBe('system');
    expect(nextTab('system', -1, noPlanet)).toBe('codex');
  });

  it('keeps the current tab when nothing else is available', () => {
    expect(nextTab('system', 1, (t) => t === 'system')).toBe('system');
  });

  it('moves to the first available tab when the current one is not available', () => {
    expect(nextTab('planet', 1, (t) => t !== 'planet')).toBe('codex');
  });
});
