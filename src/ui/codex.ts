// The codex on screen (TAB): open questions first, as they say where to go on, then the insights and the entries.
// Each entry can be named by the player, shows where it was found (a link to that place), when, and its photo.
// Export and import save the codex as a file. It is the codex tab of the menu (ui/menu.ts); main.ts fills it.
import { postcardFile, postcardLines } from '../systems/postcard';
import { CATEGORY_LABEL } from '../data/codex';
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
  /** the postcard (Plan 5.10): the photo with the address and date under it, saved as a picture */
  private postcard(id: string) {
    const r = this.codex.records.get(id);
    if (!r?.photo) return;
    const img = new Image();
    img.onload = () => {
      const W = 1200, H = 820, photoH = 600;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      if (!g) return;
      g.fillStyle = '#f4efe3';
      g.fillRect(0, 0, W, H);
      const k = Math.min((W - 80) / img.width, (photoH - 40) / img.height);
      const w = img.width * k, h = img.height * k;
      g.drawImage(img, (W - w) / 2, 40, w, h);
      const [title, place, date] = postcardLines(this.codex.title(id), r.place, r.date);
      g.fillStyle = '#1d2433';
      g.font = '40px sans-serif';
      g.fillText(title, 40, photoH + 90);
      g.font = '30px sans-serif';
      g.fillText(place, 40, photoH + 145);
      g.fillText(date, 40, photoH + 190);
      const a = document.createElement('a');
      a.href = c.toDataURL('image/png');
      a.download = postcardFile(id);
      a.click();
      this.note = `Postkarte gespeichert: ${postcardFile(id)}`;
      this.render();
    };
    img.src = r.photo;
  }

  private note = '';
  /** the folding parts that are open (their keys): kept over the redraws */
  private opened = new Set<string>();

  constructor(private codex: Codex, private files: CodexFiles) {
    this.el = document.createElement('div');
    this.el.id = 'codex';
    this.card = this.el;
    // a folding part opens or closes: its key is remembered, so a redraw keeps it as it is
    this.card.addEventListener('toggle', (e) => {
      const d = e.target as HTMLDetailsElement;
      if (!d.dataset.key) return;
      if (d.open) this.opened.add(d.dataset.key);
      else this.opened.delete(d.dataset.key);
    }, true);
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
      } else if (t.dataset.postcard) {
        this.postcard(t.dataset.postcard);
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

  render() {
    const c = this.codex;
    const questions = c.openQuestions();
    const here = location.href.split('#')[0];
    /** a part that folds: open when the player opened it (or it is being renamed) */
    const fold = (key: string, summary: string, body: string, cls = '') => `<details class="${cls}" data-key="${esc(key)}"${this.opened.has(key) || (key.startsWith('e:') && this.editing === key.slice(2)) ? ' open' : ''}><summary>${summary}</summary>${body}</details>`;
    let html = '';
    if (!c.known.length) {
      html += '<p class="dim">Noch leer. F sendet einen Scan-Puls; was er trifft, wird markiert. Aus der Nähe anvisieren und E halten analysiert es.</p>';
    }
    // the goal: the first open question, the way on; the others fold away below it
    html += '<h3>Ziel</h3>';
    if (questions.length) {
      const [goal, ...rest] = questions;
      html += `<div class="codex-q"><div class="q">${esc(goal.text)}</div><div class="place">Ort: ${esc(goal.place)}</div></div>`;
      if (rest.length) {
        const more = rest.map((q) => `<div class="codex-q"><div class="q">${esc(q.text)}</div><div class="place">Ort: ${esc(q.place)}</div></div>`).join('');
        html += fold('fragen', `${rest.length} weitere offene ${rest.length === 1 ? 'Frage' : 'Fragen'}`, more, 'codex-more');
      }
    } else {
      html += '<p class="dim">Gerade kein offenes Ziel. Scannen, sammeln und die Umgebung ansehen; neue Fragen kommen mit den Funden.</p>';
    }
    // the entries: one line each, the details (place, photo, text) open on a click
    if (c.known.length) {
      html += `<h3>Einträge <span class="dim">${c.known.length}</span></h3>`;
      for (const id of [...c.known].reverse()) {
        const e = c.entry(id)!;
        const r = c.records.get(id) ?? {};
        const rename = this.editing === id
          ? `<input data-name="${esc(id)}" value="${esc(c.title(id))}" maxlength="60" aria-label="Name">`
          : `<button class="link" data-rename="${esc(id)}">umbenennen</button>`;
        let inner = `<div class="rename">${rename}</div>`;
        if (r.place) inner += `<div class="dim">Gefunden am <a href="${esc(here + r.place)}" target="_blank" rel="noopener">${esc(r.place)}</a>${r.date ? ` · ${esc(r.date)}` : ''}</div>`;
        if (r.photo) inner += `<img class="photo" alt="Foto von ${esc(c.title(id))}" src="${r.photo}"><div class="dim">Foto: ${WORDS[r.rating ?? 0]} · <button class="link" data-postcard="${esc(id)}">Postkarte speichern</button></div>`;
        inner += `<p>${esc(e.text)}</p>`;
        if ((r.rating ?? 0) === 2 && e.photoText) inner += `<p class="extra">${esc(e.photoText)}</p>`;
        const summary = `<span class="title">${esc(c.title(id))}</span> <span class="dim">· ${CATEGORY_LABEL[e.category]}${r.date ? ` · ${esc(r.date)}` : ''}</span>`;
        html += fold(`e:${id}`, summary, inner, 'codex-e');
      }
    }
    // what the player has learned: the insights, the answered ones marked
    if (c.insights.length) {
      html += '<h3>Erkenntnisse</h3>';
      for (const i of [...c.insights].reverse()) {
        const label = i.guess && !c.answered(i.id) ? 'Vermutung · ' : '';
        html += `<div class="codex-i${c.answered(i.id) ? ' done' : ''}"><div class="title">${label}${esc(i.title)}</div><p>${esc(i.text)}</p></div>`;
      }
    }
    if (c.known.length >= 2) {
      // Plan 3.1: the player pairs two entries; a pair that belongs together is a guess, the others cost nothing
      const options = [...c.known].map((id) => `<option value="${esc(id)}">${esc(c.title(id))}</option>`).join('');
      const guess = `<p class="dim">Zwei Einträge, die zusammengehören, als Vermutung zusammenlegen. Die Welt muss sie bestätigen.</p>`
        + `<p><select data-pair="a" aria-label="Erster Eintrag">${options}</select> <select data-pair="b" aria-label="Zweiter Eintrag">${options}</select> <button data-guess="1">Vermuten</button></p>`;
      html += fold('vermuten', 'Vermuten', guess, 'codex-guess');
    }
    // the file: at the foot, for keeping the codex
    if (this.note) html += `<p class="dim">${esc(this.note)}</p>`;
    html += '<div class="codex-file"><span class="dim">Datei</span> <button data-export="1">Exportieren</button> <label class="button">Importieren <input type="file" accept="application/json,.json" data-import="1" hidden></label></div>';
    html += '<p class="dim foot">Mausrad blättern · TAB oder Esc schließt</p>';
    this.card.innerHTML = html;
    const input = this.card.querySelector<HTMLInputElement>('input[data-name]');
    if (input && this.editing) {
      input.focus();
      input.select();
    }
  }
}
