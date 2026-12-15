// The menu on screen: one card with five tabs, the codex (TAB), the planet map (M on a planet), the system map (M in
// space, O from anywhere), the inventory (K) and the help (1 to 5). A key shows its tab, the key of the open tab closes the menu, another
// key switches the tab. The tabs also switch with ← → (or A D) and 1 to 4, and with a click: the mouse is locked to
// the game, so the menu draws a cursor of its own that the mouse moves and clicks answer for. Esc closes the menu.
// The pages are plain DOM elements (ui/codex.ts, planetmap.ts, systemmap.ts, inventory.ts); main.ts fills them. While
// the menu is open the game takes no keys but its own, and the ship flies on.

export type MenuTab = 'codex' | 'planet' | 'system' | 'inventar' | 'hilfe';

/** the tabs in their order, with their names */
export const MENU_TABS: { id: MenuTab; label: string }[] = [
  { id: 'codex', label: 'Codex' },
  { id: 'planet', label: 'Planetenkarte' },
  { id: 'system', label: 'Systemkarte' },
  { id: 'inventar', label: 'Inventar' },
  { id: 'hilfe', label: 'Hilfe' },
];

/** the tab dir steps from `current` (−1 left, +1 right) among the available ones; the ends wrap round */
export function nextTab(current: MenuTab, dir: number, available: (t: MenuTab) => boolean): MenuTab {
  const list = MENU_TABS.map((t) => t.id).filter(available);
  if (!list.length) return current;
  const i = list.indexOf(current);
  if (i < 0) return list[0];
  return list[(i + Math.sign(dir) + list.length) % list.length];
}

const ARROW = '<svg width="18" height="20" viewBox="0 0 18 20" aria-hidden="true"><path d="M2 1 L2 16 L6 12.5 L9 19 L11.5 17.9 L8.6 11.6 L14 11.6 Z" fill="#eaf2fa" stroke="#0b1320" stroke-width="1.4" stroke-linejoin="round"/></svg>';

export class Menu {
  readonly el: HTMLDivElement;
  private body: HTMLDivElement;
  private cursor: HTMLDivElement;
  private tabBtns = new Map<MenuTab, HTMLButtonElement>();
  private pages = new Map<MenuTab, HTMLElement>();
  /** the button or tab under the cursor (a highlight only) */
  private aimed: Element | null = null;
  /** the cursor, viewport pixels */
  private x = 0;
  private y = 0;
  open = false;
  tab: MenuTab = 'codex';
  /** whether a tab can be shown now: the planet map only on a planet (main.ts) */
  available: (t: MenuTab) => boolean = () => true;
  /** a tab was shown: its page is filled now (main.ts) */
  onShow: (t: MenuTab) => void = () => {};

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
    foot.textContent = '← → oder A D wechseln den Reiter · 1 bis 5 · Mit der Maus auf einen Reiter zeigen und klicken · Esc schließt';
    card.append(bar, this.body, foot);
    this.cursor = document.createElement('div');
    this.cursor.className = 'menu-cursor';
    this.cursor.innerHTML = ARROW;
    this.el.append(card, this.cursor);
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
      this.x = innerWidth / 2;
      this.y = innerHeight / 2;
      this.placeCursor();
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
    this.aim(null);
  }

  /** the neighbouring tab, left (−1) or right (+1) */
  step(dir: number) {
    if (this.open) this.show(nextTab(this.tab, dir, this.available));
  }

  /** the mouse moved (pixels): the cursor moves with it and aims at what is under it */
  move(dx: number, dy: number) {
    if (!this.open || (!dx && !dy)) return;
    this.x = Math.max(0, Math.min(innerWidth, this.x + dx));
    this.y = Math.max(0, Math.min(innerHeight, this.y + dy));
    this.placeCursor();
    this.aim(document.elementFromPoint(this.x, this.y));
  }

  /** the cursor in an element's own pixels: the system map needs it for its hover */
  pointIn(el: Element): { x: number; y: number } {
    const r = el.getBoundingClientRect();
    return { x: this.x - r.left, y: this.y - r.top };
  }

  /** a click at the cursor: a tab is shown, a button of the page is pressed; null when neither is under it */
  press(): 'tab' | 'button' | null {
    if (!this.open) return null;
    const el = document.elementFromPoint(this.x, this.y);
    if (!el || !this.el.contains(el)) return null;
    const tab = el.closest<HTMLElement>('[data-menu-tab]');
    if (tab) {
      this.show(tab.dataset.menuTab as MenuTab);
      return 'tab';
    }
    const btn = el.closest<HTMLElement>('button, label.button, summary');
    if (btn && this.body.contains(btn)) {
      btn.click();
      return 'button';
    }
    return null;
  }

  /** the wheel: the page scrolls (the codex and the inventory) */
  scroll(dy: number) {
    this.body.scrollTop += dy;
  }

  /** a text field of a page has the keys (renaming an entry): the keys are its text, not the menu's */
  typing(): boolean {
    const a = document.activeElement;
    return a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement;
  }

  private placeCursor() {
    this.cursor.style.transform = `translate(${this.x}px, ${this.y}px)`;
  }

  private aim(el: Element | null) {
    const hit = el?.closest('.menu-tab, .menu-body button, .menu-body label.button, .menu-body summary') ?? null;
    const next = hit && this.el.contains(hit) ? hit : null;
    if (next === this.aimed) return;
    this.aimed?.classList.remove('aim');
    this.aimed = next;
    next?.classList.add('aim');
  }
}
