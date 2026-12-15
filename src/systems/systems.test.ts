import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { Bus } from '../core/bus';
import { newBus } from '../core/events';
import { CODEX_ENTRIES } from '../data/codex';
import { MIRA_FINDS } from '../data/finds/mira';
import { INSIGHTS } from '../data/insights';
import { Codex } from './codex';
import { SCAN, Scanner, type ScanTarget } from './scanner';

const target = (find: string, entry: string, pos: Vector3, radius = 1): ScanTarget => ({ find, entry, body: 'mira', shape: 'stele', pos, radius, voice: 1, index: 0 });

describe('bus', () => {
  it('calls every handler of a type, and no longer after unsubscribing', () => {
    const bus = new Bus<{ a: number; b: string }>();
    const got: string[] = [];
    const off = bus.on('a', (n) => got.push(`1:${n}`));
    bus.on('a', (n) => got.push(`2:${n}`));
    bus.on('b', (s) => got.push(`b:${s}`));
    bus.emit('a', 7);
    off();
    bus.emit('a', 8);
    expect(got).toEqual(['1:7', '2:7', '2:8']);
  });
});

describe('content', () => {
  it('every insight needs and answers what exists, and every question names a place', () => {
    const entries = new Set(CODEX_ENTRIES.map((e) => e.id));
    const insights = new Set(INSIGHTS.map((i) => i.id));
    for (const i of INSIGHTS) {
      for (const n of i.needs) expect(entries.has(n), `${i.id} needs ${n}`).toBe(true);
      for (const a of i.answers ?? []) expect(insights.has(a), `${i.id} answers ${a}`).toBe(true);
      if (i.question) expect(i.question.place.length).toBeGreaterThan(10);
    }
  });

  it('every find stands for a codex entry, and every vein leads to a find', () => {
    const entries = new Set(CODEX_ENTRIES.map((e) => e.id));
    for (const f of MIRA_FINDS) {
      expect(entries.has(f.entry), f.id).toBe(true);
      if (f.shape === 'vein') expect(MIRA_FINDS.some((g) => g.id === f.toward)).toBe(true);
    }
  });
});

describe('codex', () => {
  it('draws nothing by itself: a guess waits for the player to pair its entries, and the find confirms it', () => {
    const bus = newBus();
    const codex = new Codex(bus);
    const drawn: string[] = [];
    bus.on('codex:insight', ({ insight }) => drawn.push(insight.id));
    expect(codex.learn('stele')).toBe(true);
    expect(codex.learn('stele')).toBe(false);
    codex.learn('kristallader');
    expect(drawn).toEqual([]);
    expect(codex.openQuestions()).toEqual([]);
    // a wrong pair costs nothing
    expect(codex.guess('stele', 'stele').ok).toBe(false);
    expect(codex.guess('stele', 'vermessungspunkt').ok).toBe(false);
    expect(codex.insights).toEqual([]);
    // the right pair makes the guess, which raises its question but no conclusion yet
    expect(codex.guess('kristallader', 'stele').ok).toBe(true);
    expect(codex.guess('stele', 'kristallader').ok).toBe(false);
    expect(drawn).toEqual([]);
    expect(codex.openQuestions().map((q) => q.text)).toEqual(['Wo treffen sich die Kristalladern?']);
    // the survey point, the place the guess names, confirms it
    codex.learn('vermessungspunkt');
    expect(drawn).toEqual(['vermessen']);
    expect(codex.openQuestions()).toEqual([]);
    expect(codex.answered('linien-der-stele')).toBe(true);
  });

  it('keeps the guess across a save, and reads a save from before guesses as the guesses it allows', () => {
    const bus = newBus();
    const codex = new Codex(bus);
    codex.learn('stele');
    codex.learn('kristallader');
    codex.guess('stele', 'kristallader');
    const again = new Codex(newBus());
    again.restore(codex.snapshot());
    expect(again.guesses).toEqual(['linien-der-stele']);
    expect(again.insights.map((i) => i.id)).toEqual(['linien-der-stele']);
    const old = new Codex(newBus());
    old.restore({ saveVersion: 2, entries: [{ id: 'stele' }, { id: 'kristallader' }] });
    expect(old.insights.map((i) => i.id)).toEqual(['linien-der-stele']);
  });

  it('learns from an analysis on the bus', () => {
    const bus = newBus();
    const codex = new Codex(bus);
    bus.emit('analysis:done', { target: target('x', 'kristallader', new Vector3()) });
    expect(codex.known).toEqual(['kristallader']);
    expect(codex.unread).toBe(true);
  });
});

describe('scanner', () => {
  it('the ring hits every find within reach once, nearest first, and nothing beyond', () => {
    const bus = newBus();
    const targets = [
      target('far', 'stele', new Vector3(40, 0, 0)),
      target('near', 'stele', new Vector3(0, 10, 0)),
      target('out', 'stele', new Vector3(0, 0, SCAN.range + 5)),
    ];
    const scanner = new Scanner(bus, () => targets);
    const hits: string[] = [];
    bus.on('scan:hit', ({ target }) => hits.push(target.find));
    expect(scanner.fire(new Vector3())).toBe(true);
    expect(scanner.fire(new Vector3())).toBe(false);
    for (let i = 0; i < 200 && scanner.pulse; i++) scanner.update(1 / 60);
    expect(hits).toEqual(['near', 'far']);
    expect(scanner.pulse).toBeNull();
    expect(scanner.fire(new Vector3())).toBe(true);
  });

  it('aims at a find in view within 5 m, not behind and not farther', () => {
    const near = target('near', 'stele', new Vector3(0, 1, -4), 0.5);
    const back = target('back', 'stele', new Vector3(0, 1, 3), 0.5);
    const far = target('far', 'stele', new Vector3(0, 1, -9), 0.5);
    const scanner = new Scanner(newBus(), () => [near, back, far]);
    const fwd = new Vector3(0, 0, -1);
    expect(scanner.aim(new Vector3(), new Vector3(0, 1.6, 0), fwd)?.find).toBe('near');
    expect(scanner.aim(new Vector3(), new Vector3(0, 1.6, 0), fwd.clone().negate())?.find).toBe('back');
    expect(scanner.aim(new Vector3(0, 0, -6), new Vector3(0, 1.6, -6), fwd)?.find).toBe('far');
    expect(scanner.aim(new Vector3(20, 0, 0), new Vector3(20, 1.6, 0), fwd)).toBeNull();
  });

  it('holding E for two seconds analyses once; letting go or turning to another find starts again', () => {
    const bus = newBus();
    const a = target('a', 'stele', new Vector3()), b = target('b', 'kristallader', new Vector3());
    const scanner = new Scanner(bus, () => [a, b]);
    const done: string[] = [];
    bus.on('analysis:done', ({ target }) => done.push(target.find));
    for (let i = 0; i < 60; i++) scanner.hold(a, true, 1 / 60);
    expect(scanner.hold(a, false, 1 / 60)).toBe(0);
    for (let i = 0; i < 90; i++) scanner.hold(a, true, 1 / 60);
    for (let i = 0; i < 90; i++) scanner.hold(b, true, 1 / 60);
    expect(done).toEqual([]);
    for (let i = 0; i < 40; i++) scanner.hold(b, true, 1 / 60);
    expect(done).toEqual(['b']);
  });
});

describe('codex restore', () => {
  const quiet = () => {
    const bus = newBus();
    const seen: string[] = [];
    bus.on('codex:entry', () => seen.push('entry'));
    bus.on('codex:insight', () => seen.push('insight'));
    return { codex: new Codex(bus), seen };
  };

  it('brings back the entries of a version 1 save and draws the insights, announcing nothing', () => {
    const { codex, seen } = quiet();
    const all = CODEX_ENTRIES.map((e) => e.id);
    codex.restore({ saveVersion: 1, known: [...all, 'gibt-es-nicht'] });
    expect(codex.known).toEqual(all);
    expect(codex.insights.length).toBeGreaterThan(0);
    expect(codex.unread).toBe(false);
    expect(seen).toEqual([]);
  });

  it('keeps the names, places and photos of version 2 and writes them back the same way', () => {
    const { codex } = quiet();
    const id = CODEX_ENTRIES[0].id;
    const state = { saveVersion: 2, entries: [{ id, name: 'Meine Stele', place: '#/v3/mira/1.000/2.000', date: '2026-12-13', photo: 'data:x', rating: 2 }] };
    codex.restore(state);
    expect(codex.title(id)).toBe('Meine Stele');
    expect(codex.snapshot()).toEqual({ saveVersion: 2, entries: state.entries, guesses: [] });
  });

  it('renames, keeps the best photo only, and takes the codex name back when the name is emptied', () => {
    const { codex } = quiet();
    const id = CODEX_ENTRIES[0].id;
    expect(codex.photo(id, 'a', 2)).toBe(false);
    codex.restore({ saveVersion: 2, entries: [{ id }] });
    codex.rename(id, '  Stele  ');
    expect(codex.title(id)).toBe('Stele');
    expect(codex.photo(id, 'a', 1)).toBe(true);
    expect(codex.photo(id, 'b', 0)).toBe(false);
    expect(codex.photo(id, 'c', 2)).toBe(true);
    expect(codex.records.get(id)?.photo).toBe('c');
    codex.rename(id, '   ');
    expect(codex.title(id)).toBe(CODEX_ENTRIES[0].name);
  });
});
