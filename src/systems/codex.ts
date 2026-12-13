// The codex (GDD, section 4): what has been analysed, the conclusions drawn from it and the questions
// still open. It learns from 'analysis:done' on the bus and tells of new entries and insights the same way.
// Saved in IndexedDB (src/save/store.ts) and restored on the next start: the insights are drawn again from the entries.
import type { GameBus } from '../core/events';
import { CODEX_ENTRIES } from '../data/codex';
import { INSIGHTS } from '../data/insights';
import type { CodexEntryData, InsightData } from '../data/types';

export class Codex {
  /** entry ids in the order they were learnt */
  readonly known: string[] = [];
  /** insights in the order they were drawn */
  readonly insights: InsightData[] = [];
  /** something new since the codex was last opened */
  unread = false;

  constructor(private bus: GameBus, private entries: CodexEntryData[] = CODEX_ENTRIES, private all: InsightData[] = INSIGHTS) {
    bus.on('analysis:done', ({ target }) => this.learn(target.entry));
  }

  entry(id: string): CodexEntryData | undefined {
    return this.entries.find((e) => e.id === id);
  }

  knows(id: string): boolean {
    return this.known.includes(id);
  }

  /** the codex of an earlier visit: the entries learnt, and the conclusions they bring; nothing is announced */
  restore(ids: string[]) {
    for (const id of ids) {
      if (!this.entry(id) || this.knows(id)) continue;
      this.known.push(id);
    }
    for (const insight of this.all) {
      if (this.insights.includes(insight) || !insight.needs.every((n) => this.knows(n))) continue;
      this.insights.push(insight);
    }
    this.unread = false;
  }

  /** adds an entry and draws every conclusion that now has all it needs; false if it was known already */
  learn(id: string): boolean {
    const entry = this.entry(id);
    if (!entry || this.knows(id)) return false;
    this.known.push(id);
    this.unread = true;
    this.bus.emit('codex:entry', { entry });
    for (const insight of this.all) {
      if (this.insights.includes(insight) || !insight.needs.every((n) => this.knows(n))) continue;
      this.insights.push(insight);
      this.bus.emit('codex:insight', { insight });
    }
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
}
