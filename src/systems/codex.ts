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
  /** the guesses the player has made (insight ids); older saves are read as the guesses their entries allow */
  guesses?: string[];
}

export class Codex {
  /** entry ids in the order they were learnt */
  readonly known: string[] = [];
  /** insights in the order they were drawn */
  readonly insights: InsightData[] = [];
  /** the player's additions per entry */
  readonly records = new Map<string, EntryRecord>();
  /** the guesses the player has made, insight ids in the order made (Plan 3.1) */
  readonly guesses: string[] = [];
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
    this.draw(true);
    this.onChange();
    return true;
  }

  /** whether an insight has all it needs: its entries, and the insights it comes after */
  private ready(insight: InsightData): boolean {
    return insight.needs.every((n) => this.knows(n)) && (insight.after ?? []).every((id) => this.insights.some((i) => i.id === id));
  }

  /** draws every conclusion that now has all it needs; a guess only once the player has made it */
  private draw(announce: boolean) {
    let more = true;
    while (more) {
      more = false;
      for (const insight of this.all) {
        if (this.insights.includes(insight) || !this.ready(insight)) continue;
        if (insight.guess && !this.guesses.includes(insight.id)) continue;
        this.insights.push(insight);
        more = true;
        if (announce) this.bus.emit('codex:insight', { insight });
      }
    }
  }

  /**
   * the player pairs two known entries (Plan 3.1). A pair that a guess needs makes the guess, which is written
   * down as a guess and not yet as a conclusion; the find that follows confirms it. Any other pair costs nothing.
   */
  guess(a: string, b: string): { ok: boolean; text: string } {
    if (a === b || !this.knows(a) || !this.knows(b)) return { ok: false, text: 'Wählen Sie zwei verschiedene Einträge.' };
    const hit = this.all.find((i) => i.guess && i.needs.length === 2 && i.needs.includes(a) && i.needs.includes(b));
    if (!hit) return { ok: false, text: 'Brummel: Diese beiden haben nichts miteinander zu tun, soweit ich sehe.' };
    if (this.guesses.includes(hit.id)) return { ok: false, text: 'Brummel: Diese Vermutung steht schon.' };
    this.guesses.push(hit.id);
    this.draw(false);
    this.onChange();
    return { ok: true, text: `Vermutung notiert: ${hit.title}. Gehen Sie dem Hinweis nach, ob die Welt sie bestätigt.` };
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
      guesses: [...this.guesses],
    };
  }

  /** empties the codex (an import replaces what there is) */
  reset() {
    this.known.length = 0;
    this.insights.length = 0;
    this.guesses.length = 0;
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
    // saves before the guesses (Plan 3.1) drew them by themselves: those stay drawn
    const saved = 'guesses' in state && Array.isArray(state.guesses) ? state.guesses : null;
    const guesses = saved ?? this.all.filter((i) => i.guess && i.needs.every((n) => this.knows(n))).map((i) => i.id);
    this.guesses.push(...guesses.filter((id) => this.all.some((i) => i.id === id && i.guess) && !this.guesses.includes(id)));
    this.draw(false);
    this.unread = false;
  }
}
