// The help on screen: the menu's help tab. Short tips in groups (data/logbook.ts), the same for every game. The keys
// as a whole are on the start screen under Steuerung. Static: it is drawn once. It is the help tab of the menu
// (ui/menu.ts).
import { LOGBOOK_GROUPS } from '../data/logbook';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class HelpView {
  /** the page */
  readonly el: HTMLDivElement;

  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'hilfe';
    let html = '<p class="dim">Alle Tasten stehen auf dem Startbildschirm unter Steuerung.</p>';
    for (const g of LOGBOOK_GROUPS) {
      html += `<h3>${esc(g.title)}</h3>`;
      for (const t of g.tips) html += `<div class="help-tip"><div class="title">${esc(t.title)}</div><p>${esc(t.text)}</p></div>`;
    }
    this.el.innerHTML = html;
  }
}
