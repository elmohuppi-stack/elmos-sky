// The codex (GDD, section 4): what has been analysed, the conclusions drawn from it and the questions still
// open. Each entry keeps its own record: a name the player gave it, the address where it was found, the date,
// a photo and how good the photo is. It learns from 'analysis:done' on the bus and tells of new entries and
// insights the same way. Changes are handed to onChange (main.ts saves them, src/save/store.ts).
import type { GameBus } from '../core/events';
import { CODEX_ENTRIES } from '../data/codex';
import { INSIGHTS } from '../data/insights';
import type { CodexEntryData, InsightData } from '../data/types';
import { addressOf } from '../universe/address';

/** what the player has added to an entry */
export interface EntryRecord {
  /** the name the player gave it, if not the codex's own */
  name?: string;
  /** where it was analysed: the place's address (GDD, section 14) */
  place?: string;
  /** when it was analysed, ISO date */
  date?: string;
  /** a photo (JPEG as a data URL) and how good it is, 0..2 */
  photo?: string;
  rating?: number;
}

/** the codex as saved: entries in the order learnt, each with its record */
export interface CodexState {
  saveVersion: number;
  entries: ({ id: string } & EntryRecord)[];
}

export class Codex {
  /** entry ids in the order they were learnt */
  readonly known: string[] = [];
  /** insights in the order they were drawn */
  readonly insights: InsightData[] = [];
  /** the player's additions per entry */
  readonly records = new Map<string, EntryRecord>();
  /** something new since the codex was last opened */
  unread = false;
  /** told of every change worth saving */
  onChange: () => void = () => {};

  constructor(private bus: GameBus, private entries: CodexEntryData[] = CODEX_ENTRIES, private all: InsightData[] = INSIGHTS) {
    bus.on('analysis:done', ({ target }) => {
      const dir = target.pos.clone().normalize();
      this.learn(target.entry, { place: addressOf(target.body, dir), date: new Date().toISOString().slice(0, 10) });
    });
  }

  entry(id: string): CodexEntryData | undefined {
    return this.entries.find((e) => e.id === id);
  }

  knows(id: string): boolean {
    return this.known.includes(id);
  }

  /** the name shown: the player's own, else the codex's */
  title(id: string): string {
    return this.records.get(id)?.name ?? this.entry(id)?.name ?? id;
  }

  /** adds an entry and draws every conclusion that now has all it needs; false if it was known already */
  learn(id: string, record?: EntryRecord): boolean {
    const entry = this.entry(id);
    if (!entry || this.knows(id)) return false;
    this.known.push(id);
    if (record) this.records.set(id, { ...record });
    this.unread = true;
    this.bus.emit('codex:entry', { entry });
    for (const insight of this.all) {
      if (this.insights.includes(insight) || !insight.needs.every((n) => this.knows(n))) continue;
      this.insights.push(insight);
      this.bus.emit('codex:insight', { insight });
    }
    this.onChange();
    return true;
  }

  /** the player names an entry; an empty name takes the codex's name back */
  rename(id: string, name: string) {
    if (!this.knows(id)) return;
    const r = this.records.get(id) ?? {};
    const clean = name.trim().slice(0, 60);
    if (clean) r.name = clean;
    else delete r.name;
    this.records.set(id, r);
    this.onChange();
  }

  /** a photo of a known entry: kept when it is better than the one there, or when there is none */
  photo(id: string, data: string, rating: number): boolean {
    if (!this.knows(id)) return false;
    const r = this.records.get(id) ?? {};
    if (r.photo && (r.rating ?? 0) >= rating) return false;
    r.photo = data;
    r.rating = rating;
    this.records.set(id, r);
    this.onChange();
    return true;
  }

  /** the questions raised and not yet answered, newest first */
  openQuestions(): { insight: InsightData; text: string; place: string }[] {
    const answered = new Set(this.insights.flatMap((i) => i.answers ?? []));
    return this.insights
      .filter((i) => i.question && !answered.has(i.id))
      .map((i) => ({ insight: i, ...i.question! }))
      .reverse();
  }

  /** whether an insight has been answered by a later one */
  answered(id: string): boolean {
    return this.insights.some((i) => i.answers?.includes(id));
  }

  /** everything the player has, for the save game and the export */
  snapshot(): CodexState {
    return {
      saveVersion: 2,
      entries: this.known.map((id) => ({ id, ...(this.records.get(id) ?? {}) })),
    };
  }

  /** empties the codex (an import replaces what there is) */
  reset() {
    this.known.length = 0;
    this.insights.length = 0;
    this.records.clear();
    this.unread = false;
  }

  /**
   * the codex of an earlier visit or an export: the entries and what the player added. Version 1 saved only the
   * ids. Nothing is announced, and unknown entries are ignored. Insights are drawn again from the entries.
   */
  restore(state: CodexState | { saveVersion: number; known: string[] }) {
    const list = 'entries' in state ? state.entries : state.known.map((id) => ({ id }));
    for (const { id, ...rec } of list) {
      if (!this.entry(id) || this.knows(id)) continue;
      this.known.push(id);
      if (Object.keys(rec).length) this.records.set(id, rec);
    }
    for (const insight of this.all) {
      if (this.insights.includes(insight) || !insight.needs.every((n) => this.knows(n))) continue;
      this.insights.push(insight);
    }
    this.unread = false;
  }
}
