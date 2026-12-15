// The inventory on screen (K, on foot or in the ship): the tool in hand, the three counters (Plan 5.6), and the list
// of finds the codex knows, newest first. A plain panel over the game; while it is open the game takes no keys but K
// and Esc (main.ts).
import { resource } from '../data/resources';
import type { Inventory } from '../systems/inventory';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class InventoryView {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  open = false;

  /** finds: the names of the finds the codex knows, newest first (main.ts) */
  constructor(parent: HTMLElement, private inventory: Inventory, private finds: () => string[] = () => []) {
    this.el = document.createElement('div');
    this.el.id = 'inventory';
    this.el.className = 'hidden';
    this.card = document.createElement('div');
    this.card.className = 'inventory-card';
    this.el.append(this.card);
    parent.append(this.el);
    const style = document.createElement('style');
    style.textContent = `
      #inventory { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(5, 10, 18, 0.45); pointer-events: none; }
      #inventory .inventory-card { pointer-events: auto; width: min(34rem, calc(100vw - 2rem)); box-sizing: border-box; padding: 1.2rem 1.5rem; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; font-size: 0.9rem; line-height: 1.45; }
      #inventory h2 { margin: 0 0 0.4rem; letter-spacing: 0.08em; }
      #inventory h3 { margin: 0.9rem 0 0.3rem; font-size: 0.85rem; letter-spacing: 0.06em; }
      #inventory .dim { color: var(--dim); }
      #inventory .row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0.6rem; border-bottom: 1px solid var(--line); }
      #inventory ul { margin: 0; padding-left: 1.1rem; }
    `;
    this.el.append(style);
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) this.render();
  }

  render() {
    const inv = this.inventory;
    let html = '<h2>Inventar</h2>';
    html += `<div class="row"><span>Werkzeug</span><span>${inv.hasTool() ? 'in der Hand (B zum Abbauen)' : 'nicht dabei'}</span></div>`;
    for (const r of inv.list()) {
      html += `<div class="row"><span>${esc(resource(r.id).plural)}</span><span>${r.n}</span></div>`;
    }
    const finds = this.finds();
    html += '<h3>Fundstücke</h3>';
    html += finds.length ? `<ul>${finds.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '<p class="dim">Noch keine. Scannen und analysieren Sie Dinge in der Welt.</p>';
    html += '<p class="dim">K oder Esc schließt das Inventar.</p>';
    this.card.innerHTML = html;
  }
}
