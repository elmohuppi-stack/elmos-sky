// The codex on screen (TAB): open questions first, as they say where to go on, then the insights and the
// entries. A plain panel over the game; while it is open the game takes no keys but TAB (main.ts).
import { CATEGORY_LABEL } from '../data/codex';
import type { Codex } from '../systems/codex';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class CodexView {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  open = false;

  constructor(parent: HTMLElement, private codex: Codex) {
    this.el = document.createElement('div');
    this.el.id = 'codex';
    this.el.className = 'hidden';
    this.card = document.createElement('div');
    this.card.className = 'codex-card';
    this.el.append(this.card);
    parent.append(this.el);
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) {
      this.render();
      this.codex.unread = false;
    }
  }

  /** the mouse wheel while the pointer is locked: scroll the panel */
  scroll(dy: number) {
    this.card.scrollTop += dy;
  }

  render() {
    const c = this.codex;
    const questions = c.openQuestions();
    let html = '<h2>Codex</h2>';
    if (!c.known.length) {
      html += '<p class="dim">Noch leer. F sendet einen Scan-Puls; was er trifft, wird markiert. Aus der Nähe anvisieren und E halten analysiert es.</p>';
    }
    if (questions.length) {
      html += '<h3>Offene Fragen</h3>';
      for (const q of questions) html += `<div class="codex-q"><div class="q">${esc(q.text)}</div><div class="place">Ort: ${esc(q.place)}</div></div>`;
    }
    if (c.insights.length) {
      html += '<h3>Erkenntnisse</h3>';
      for (const i of [...c.insights].reverse()) {
        html += `<div class="codex-i${c.answered(i.id) ? ' done' : ''}"><div class="title">${esc(i.title)}</div><p>${esc(i.text)}</p></div>`;
      }
    }
    if (c.known.length) {
      html += `<h3>Einträge <span class="dim">${c.known.length}</span></h3>`;
      for (const id of [...c.known].reverse()) {
        const e = c.entry(id)!;
        html += `<div class="codex-e"><div class="title">${esc(e.name)} <span class="dim">· ${CATEGORY_LABEL[e.category]}</span></div><p>${esc(e.text)}</p></div>`;
      }
    }
    html += '<p class="dim foot">Mausrad blättern · TAB schließen</p>';
    this.card.innerHTML = html;
  }
}
