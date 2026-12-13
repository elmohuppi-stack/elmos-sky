// The inventory on screen (K, on foot or in the ship): the tool in hand, then the 16 slots with what each holds and
// how full it is. A plain panel over the game; while it is open the game takes no keys but K and Esc (main.ts).
import { INVENTORY, type Inventory } from '../systems/inventory';
import { resource } from '../data/resources';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class InventoryView {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  open = false;

  constructor(parent: HTMLElement, private inventory: Inventory) {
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
      #inventory .dim { color: var(--dim); }
      #inventory .row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.3rem 0.6rem; border-bottom: 1px solid var(--line); }
      #inventory .slots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.4rem; margin-top: 0.7rem; }
      #inventory .slot { min-height: 3.4rem; padding: 0.35rem 0.45rem; border: 1px solid var(--line); border-radius: 8px; }
      #inventory .slot.full { border-color: var(--accent); }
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
    const used = INVENTORY.slots - inv.free;
    let html = `<h2>Inventar</h2><p class="dim">${used} von ${INVENTORY.slots} Plätzen belegt, jeder Platz bis ${INVENTORY.stack} Stück.</p>`;
    html += `<div class="row"><span>Werkzeug</span><span>${inv.hasTool() ? 'in der Hand (B zum Abbauen)' : 'nicht dabei'}</span></div>`;
    html += '<div class="slots">';
    for (const s of inv.stacks()) {
      if (!s) {
        html += '<div class="slot"><span class="dim">leer</span></div>';
        continue;
      }
      const r = resource(s.id);
      html += `<div class="slot${s.n >= INVENTORY.stack ? ' full' : ''}"><div>${esc(r.plural)}</div><div>${s.n} / ${INVENTORY.stack}</div></div>`;
    }
    html += '</div>';
    html += '<p class="dim">K oder Esc schließt das Inventar.</p>';
    this.card.innerHTML = html;
  }
}
