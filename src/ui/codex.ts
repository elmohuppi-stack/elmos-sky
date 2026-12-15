// The codex on screen (TAB): open questions first, as they say where to go on, then the insights and the entries.
// Each entry can be named by the player, shows where it was found (a link to that place), when, and its photo.
// Export and import save the codex as a file. A plain panel over the game; while it is open the game takes no
// keys but TAB (main.ts).
import { CATEGORY_LABEL } from '../data/codex';
import { LOGBOOK_TIPS } from '../data/logbook';
import type { Codex } from '../systems/codex';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const WORDS = ['verwackelt', 'brauchbar', 'gelungen'];

export interface CodexFiles {
  /** downloads the codex as a file */
  export(): void;
  /** takes an imported codex (already parsed); returns what to tell the player */
  import(data: unknown): string;
}

export class CodexView {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  private editing: string | null = null;
  private note = '';
  open = false;

  constructor(parent: HTMLElement, private codex: Codex, private files: CodexFiles) {
    this.el = document.createElement('div');
    this.el.id = 'codex';
    this.el.className = 'hidden';
    this.card = document.createElement('div');
    this.card.className = 'codex-card';
    this.el.append(this.card);
    parent.append(this.el);
    this.card.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.dataset.guess !== undefined) {
        const a = this.card.querySelector<HTMLSelectElement>('select[data-pair="a"]')?.value ?? '';
        const b = this.card.querySelector<HTMLSelectElement>('select[data-pair="b"]')?.value ?? '';
        const r = this.codex.guess(a, b);
        this.note = r.text;
        this.render();
      } else if (t.dataset.rename) {
        this.editing = t.dataset.rename;
        this.render();
        this.card.querySelector<HTMLInputElement>('input[data-name]')?.focus();
      } else if (t.dataset.export !== undefined) {
        this.files.export();
      }
    });
    this.card.addEventListener('keydown', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.name && e.key === 'Enter') t.blur();
      if (t.dataset.name && e.key === 'Escape') {
        this.editing = null;
        this.render();
      }
    });
    this.card.addEventListener('focusout', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.name && this.editing === t.dataset.name) {
        this.codex.rename(t.dataset.name, t.value);
        this.editing = null;
        this.render();
      }
    });
    this.card.addEventListener('change', async (e) => {
      const t = e.target as HTMLInputElement;
      if (t.dataset.import === undefined || !t.files?.[0]) return;
      try {
        this.note = this.files.import(JSON.parse(await t.files[0].text()));
      } catch {
        this.note = 'Diese Datei ist kein Codex.';
      }
      t.value = '';
      this.render();
    });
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
    const here = location.href.split('#')[0];
    let html = '<h2>Logbuch und Codex</h2>';
    if (!c.known.length) {
      html += '<p class="dim">Noch leer. F sendet einen Scan-Puls; was er trifft, wird markiert. Aus der Nähe anvisieren und E halten analysiert es.</p>';
    }
    // the goal: the first open question, the way on; the others follow below
    html += '<h3>Ziel</h3>';
    if (questions.length) {
      const [goal, ...rest] = questions;
      html += `<div class="codex-q"><div class="q">${esc(goal.text)}</div><div class="place">Ort: ${esc(goal.place)}</div></div>`;
      if (rest.length) {
        html += '<h3>Weitere offene Fragen</h3>';
        for (const q of rest) html += `<div class="codex-q"><div class="q">${esc(q.text)}</div><div class="place">Ort: ${esc(q.place)}</div></div>`;
      }
    } else {
      html += '<p class="dim">Gerade kein offenes Ziel. Scannen, sammeln und die Umgebung ansehen; neue Fragen kommen mit den Funden.</p>';
    }
    html += '<h3>Wie geht das?</h3>';
    for (const t of LOGBOOK_TIPS) html += `<div class="codex-i"><div class="title">${esc(t.title)}</div><p>${esc(t.text)}</p></div>`;
    if (c.known.length >= 2) {
      // Plan 3.1: the player pairs two entries; a pair that belongs together is a guess, the others cost nothing
      const options = [...c.known].map((id) => `<option value="${esc(id)}">${esc(c.title(id))}</option>`).join('');
      html += '<h3>Vermuten</h3><p class="dim">Zwei Einträge, die zusammengehören, als Vermutung zusammenlegen. Die Welt muss sie bestätigen.</p>';
      html += `<p><select data-pair="a" aria-label="Erster Eintrag">${options}</select> <select data-pair="b" aria-label="Zweiter Eintrag">${options}</select> <button data-guess="1">Vermuten</button></p>`;
    }
    if (c.insights.length) {
      html += '<h3>Erkenntnisse</h3>';
      for (const i of [...c.insights].reverse()) {
        const label = i.guess && !c.answered(i.id) ? 'Vermutung · ' : '';
        html += `<div class="codex-i${c.answered(i.id) ? ' done' : ''}"><div class="title">${label}${esc(i.title)}</div><p>${esc(i.text)}</p></div>`;
      }
    }
    if (c.known.length) {
      html += `<h3>Einträge <span class="dim">${c.known.length}</span></h3>`;
      for (const id of [...c.known].reverse()) {
        const e = c.entry(id)!;
        const r = c.records.get(id) ?? {};
        const title = this.editing === id
          ? `<input data-name="${esc(id)}" value="${esc(c.title(id))}" maxlength="60" aria-label="Name">`
          : `${esc(c.title(id))} <span class="dim">· ${CATEGORY_LABEL[e.category]}</span> <button class="link" data-rename="${esc(id)}">umbenennen</button>`;
        html += `<div class="codex-e"><div class="title">${title}</div>`;
        if (r.place) html += `<div class="dim">Gefunden am <a href="${esc(here + r.place)}" target="_blank" rel="noopener">${esc(r.place)}</a>${r.date ? ` · ${esc(r.date)}` : ''}</div>`;
        if (r.photo) html += `<img class="photo" alt="Foto von ${esc(c.title(id))}" src="${r.photo}"><div class="dim">Foto: ${WORDS[r.rating ?? 0]}</div>`;
        html += `<p>${esc(e.text)}</p>`;
        if ((r.rating ?? 0) === 2 && e.photoText) html += `<p class="extra">${esc(e.photoText)}</p>`;
        html += '</div>';
      }
    }
    html += '<h3>Datei</h3><p class="dim">Der Codex als Datei sichern oder einen Codex einlesen (ersetzt den jetzigen).</p>';
    html += '<p><button data-export="1">Exportieren</button> <label class="button">Importieren <input type="file" accept="application/json,.json" data-import="1" hidden></label></p>';
    if (this.note) html += `<p class="dim">${esc(this.note)}</p>`;
    html += '<p class="dim foot">Mausrad blättern · R Foto · TAB schließen</p>';
    this.card.innerHTML = html;
    const input = this.card.querySelector<HTMLInputElement>('input[data-name]');
    if (input && this.editing) {
      input.focus();
      input.select();
    }
  }
}
