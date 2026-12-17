// The menu on screen: one card with seven tabs, the codex (TAB), the planet map (M on a planet), the system map (M in
// space, O from anywhere), the inventory (K), the research station (I, landed in the ship) the help and the game (pause, settings; 1 to 7). A key shows its tab, the key of the open tab closes the menu, another
// key switches the tab. The tabs also switch with ← → (or A D) and 1 to 4, and with a click. While the menu is open the
// game lets go of the mouse (main.ts), so the system cursor shows and the pages get clicks and wheel like any page. Esc closes the menu.
// The pages are plain DOM elements (ui/codex.ts, planetmap.ts, systemmap.ts, inventory.ts); main.ts fills them. While
// the menu is open the game takes no keys but its own, and the ship flies on.

export type MenuTab = 'codex' | 'planet' | 'system' | 'inventar' | 'forschung' | 'hilfe' | 'spiel';

/** the tabs in their order, with their names */
export const MENU_TABS: { id: MenuTab; label: string }[] = [
  { id: 'codex', label: 'Codex' },
  { id: 'planet', label: 'Planetenkarte' },
  { id: 'system', label: 'Systemkarte' },
  { id: 'inventar', label: 'Inventar' },
  { id: 'forschung', label: 'Forschung' },
  { id: 'hilfe', label: 'Hilfe' },
  { id: 'spiel', label: 'Spiel' },
];

/** the tab dir steps from `current` (−1 left, +1 right) among the available ones; the ends wrap round */
export function nextTab(current: MenuTab, dir: number, available: (t: MenuTab) => boolean): MenuTab {
  const list = MENU_TABS.map((t) => t.id).filter(available);
  if (!list.length) return current;
  const i = list.indexOf(current);
  if (i < 0) return list[0];
  return list[(i + Math.sign(dir) + list.length) % list.length];
}

export class Menu {
  readonly el: HTMLDivElement;
  private body: HTMLDivElement;
  private tabBtns = new Map<MenuTab, HTMLButtonElement>();
  private pages = new Map<MenuTab, HTMLElement>();
  open = false;
  tab: MenuTab = 'codex';
  /** whether a tab can be shown now: the planet map only on a planet (main.ts) */
  available: (t: MenuTab) => boolean = () => true;
  /** a tab was shown: its page is filled now (main.ts) */
  onShow: (t: MenuTab) => void = () => {};
  /** the menu opened or closed (main.ts frees and takes the mouse) */
  onOpenChange: (open: boolean) => void = () => {};

  constructor(parent: HTMLElement, pages: Record<MenuTab, HTMLElement>) {
    this.el = document.createElement('div');
    this.el.id = 'menu';
    this.el.className = 'hidden';
    const card = document.createElement('div');
    card.className = 'menu-card';
    const bar = document.createElement('div');
    bar.className = 'menu-tabs';
    bar.setAttribute('role', 'tablist');
    this.body = document.createElement('div');
    this.body.className = 'menu-body';
    for (const t of MENU_TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-tab';
      b.setAttribute('role', 'tab');
      b.dataset.menuTab = t.id;
      b.textContent = t.label;
      b.addEventListener('click', () => this.show(t.id));
      bar.append(b);
      this.tabBtns.set(t.id, b);
      const page = pages[t.id];
      page.hidden = true;
      page.classList.add('menu-page');
      this.body.append(page);
      this.pages.set(t.id, page);
    }
    const foot = document.createElement('p');
    foot.className = 'menu-foot';
    foot.textContent = '← → oder A D wechseln den Reiter · 1 bis 7 · Mit der Maus auf einen Reiter klicken · Esc schließt';
    card.append(bar, this.body, foot);
    this.el.append(card);
    parent.append(this.el);
  }

  /** opens the menu on a tab, or moves to it; a tab that is not available stays as it is */
  show(t: MenuTab) {
    if (!this.available(t)) return;
    for (const [id, b] of this.tabBtns) b.hidden = !this.available(id);
    const same = this.open && this.tab === t;
    if (!this.open) {
      this.open = true;
      this.el.classList.remove('hidden');
      this.onOpenChange(true);
    }
    if (!same) this.body.scrollTop = 0;
    this.tab = t;
    for (const [id, b] of this.tabBtns) b.setAttribute('aria-selected', String(id === t));
    for (const [id, p] of this.pages) p.hidden = id !== t;
    this.onShow(t);
  }

  /** the key of a tab: closes the menu when that tab is open, else shows it */
  toggle(t: MenuTab) {
    if (this.open && this.tab === t) this.close();
    else this.show(t);
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.classList.add('hidden');
    this.onOpenChange(false);
  }

  /** the neighbouring tab, left (−1) or right (+1) */
  step(dir: number) {
    if (this.open) this.show(nextTab(this.tab, dir, this.available));
  }

  /** a text field of a page has the keys (renaming an entry): the keys are its text, not the menu's */
  typing(): boolean {
    const a = document.activeElement;
    return a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement;
  }
}
