// The help on screen: the menu's help tab. Its topics are tabs of their own: one per group of tips (data/logbook.ts),
// and one with every key of the game as it is set now (the key map, which the player may change on the start screen
// under Steuerung). The tips are the same for every game; the keys are drawn again each time the tab is shown
// (refresh). It is the help tab of the menu (ui/menu.ts).
import { LOGBOOK_GROUPS } from '../data/logbook';
import { ACTIONS, GROUPS, keyName, type Keymap } from '../core/keys';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class HelpView {
  /** the page */
  readonly el: HTMLDivElement;
  private btns = new Map<string, HTMLButtonElement>();
  private pages = new Map<string, HTMLElement>();
  private keysPage: HTMLDivElement;

  /** the keymap is read when the page is drawn: the key map is made after the menu */
  constructor(private keymap: () => Keymap) {
    this.el = document.createElement('div');
    this.el.id = 'hilfe';
    const bar = document.createElement('div');
    bar.className = 'help-tabs';
    bar.setAttribute('role', 'tablist');
    const body = document.createElement('div');
    body.className = 'help-body';
    for (const g of LOGBOOK_GROUPS) {
      const page = document.createElement('div');
      page.innerHTML = g.tips.map((t) => `<div class="help-tip"><div class="title">${esc(t.title)}</div><p>${esc(t.text)}</p></div>`).join('');
      this.add(g.title, page, bar, body);
    }
    this.keysPage = document.createElement('div');
    this.keysPage.className = 'help-keys';
    this.add('Tasten', this.keysPage, bar, body);
    this.el.append(bar, body);
    this.show(LOGBOOK_GROUPS[0].title);
  }

  /** the keys as they are set now: the page of the keys is drawn again */
  refresh() {
    const km = this.keymap();
    let html = '<p class="dim">Alle Tasten. Ändern lassen sie sich auf dem Startbildschirm unter Steuerung.</p>';
    for (const g of GROUPS) {
      const rows = ACTIONS.filter((a) => a.group === g.id).map((a) => {
        // the same name twice (Shift on both sides) is shown once
        const names = [...new Set([km.key(a.id), ...(a.fixed ?? [])].map(keyName))].map((n) => `<span class="key">${esc(n)}</span>`).join(' ');
        return `<div class="help-keys-row"><span>${esc(a.label)}</span><span>${names}</span></div>`;
      });
      if (rows.length) html += `<h3>${esc(g.label)}</h3>${rows.join('')}`;
    }
    this.keysPage.innerHTML = html;
  }

  private add(label: string, page: HTMLElement, bar: HTMLElement, body: HTMLElement) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'help-tab';
    b.setAttribute('role', 'tab');
    b.textContent = label;
    b.addEventListener('click', () => this.show(label));
    bar.append(b);
    this.btns.set(label, b);
    page.hidden = true;
    page.classList.add('help-page');
    body.append(page);
    this.pages.set(label, page);
  }

  /** the topic shown: its tab is selected, the others are hidden */
  private show(label: string) {
    for (const [id, b] of this.btns) b.setAttribute('aria-selected', String(id === label));
    for (const [id, p] of this.pages) p.hidden = id !== label;
  }
}
