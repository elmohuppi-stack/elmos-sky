// The key list in the settings (start screen and pause screen): each action with its key. A click on a key waits for
// the next key; a key that another action answers in the same area is not taken at once: the list names that action
// and offers to swap the two keys. Escape cancels. The map is core/keys.ts; this file only shows it and asks.
import { ACTIONS, GROUPS, keyName, actionOf, type ActionData, type Keymap } from '../core/keys';

export class KeySettings {
  /** the action waiting for its key, if any */
  private waiting: string | null = null;
  /** a clash waiting for the player's answer: the action and its new key, and the action it clashes with */
  private clash: { id: string; code: string; with: ActionData } | null = null;
  private message = '';

  constructor(
    private root: HTMLElement,
    private keys: Keymap,
    private onChange: () => void,
  ) {
    // the keys are caught before the game sees them, but only while one waits for its key
    window.addEventListener('keydown', (e) => this.onKey(e), { capture: true });
    this.render();
  }

  /** the list, grouped by where the actions answer */
  render() {
    const r = this.root;
    r.replaceChildren();
    for (const g of GROUPS) {
      const items = ACTIONS.filter((a) => a.group === g.id);
      if (!items.length) continue;
      const h = document.createElement('h4');
      h.textContent = g.label;
      r.append(h);
      for (const a of items) r.append(this.row(a));
    }
    const line = document.createElement('p');
    line.className = 'keymsg';
    line.setAttribute('role', 'status');
    line.textContent = this.messageText();
    r.append(line);
    if (this.clash) {
      const row = document.createElement('div');
      row.className = 'kbtns';
      const swap = this.button('Tauschen', () => this.swap());
      const cancel = this.button('Abbrechen', () => this.cancelClash());
      row.append(swap, cancel);
      r.append(row);
    }
    const reset = document.createElement('div');
    reset.className = 'kbtns';
    reset.append(this.button('Standard wiederherstellen', () => this.resetAll()));
    r.append(reset);
  }

  private row(a: ActionData): HTMLElement {
    const div = document.createElement('div');
    div.className = 'krow';
    const label = document.createElement('span');
    label.textContent = a.label;
    const key = document.createElement('button');
    key.type = 'button';
    key.className = 'kbtn';
    key.dataset.action = a.id;
    key.textContent = this.waiting === a.id ? 'Taste drücken …' : keyName(this.keys.key(a.id));
    if (this.waiting === a.id) key.classList.add('wait');
    key.addEventListener('click', (e) => {
      e.stopPropagation();
      this.clash = null;
      this.message = '';
      this.waiting = a.id;
      this.render();
    });
    div.append(label, key);
    return div;
  }

  private button(text: string, on: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = text;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      on();
    });
    return b;
  }

  private messageText(): string {
    if (this.waiting) return `Drücke die neue Taste für „${actionOf(this.waiting)?.label ?? ''}“. Esc bricht ab.`;
    if (this.clash) return `Diese Taste hat schon „${this.clash.with.label}“ in demselben Bereich. Tauschen die beiden?`;
    return this.message;
  }

  private onKey(e: KeyboardEvent) {
    if (!this.waiting) return;
    // the key is this list's now: the game does not see it
    e.preventDefault();
    e.stopImmediatePropagation();
    const id = this.waiting;
    if (e.code === 'Escape') {
      this.waiting = null;
      this.message = 'Nichts geändert.';
      this.render();
      return;
    }
    this.waiting = null;
    const c = this.keys.check(id, e.code);
    if (c.ok) {
      this.keys.set(id, e.code);
      this.message = `„${actionOf(id)?.label}“ liegt jetzt auf ${keyName(e.code)}.`;
      this.saved();
    } else if (c.reason === 'reserved') {
      this.message = `${keyName(e.code)} lässt sich nicht belegen: das Spiel oder der Browser hat sie. Eine andere Taste wählen.`;
    } else if (c.with.length === 1) {
      this.clash = { id, code: e.code, with: c.with[0] };
    } else {
      this.message = `${keyName(e.code)} ist mehrfach belegt (${c.with.map((a) => a.label).join(', ')}). Eine andere Taste wählen.`;
    }
    this.render();
  }

  private swap() {
    if (!this.clash) return;
    const { id, code } = this.clash;
    const name = actionOf(id)?.label ?? '';
    this.keys.set(id, code, true);
    this.message = `„${name}“ liegt jetzt auf ${keyName(code)}; die Taste von „${this.clash.with.label}“ ist die alte.`;
    this.clash = null;
    this.saved();
  }

  private cancelClash() {
    this.clash = null;
    this.message = 'Nichts geändert.';
    this.render();
  }

  private resetAll() {
    this.keys.reset();
    this.waiting = null;
    this.clash = null;
    this.message = 'Alle Tasten sind wieder die Standardtasten.';
    this.saved();
  }

  private saved() {
    this.onChange();
    this.render();
  }
}
