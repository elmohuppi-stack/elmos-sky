// The inventory on screen (K, on foot or in the ship): the tool in hand, the three counters (Plan 5.6), and the list
// of finds the codex knows, newest first. It is the inventory tab of the menu (ui/menu.ts); main.ts fills it.
import { resource } from '../data/resources';
import type { Inventory } from '../systems/inventory';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class InventoryView {
  /** the page */
  readonly el: HTMLDivElement;

  /** finds: the names of the finds the codex knows, newest first (main.ts) */
  constructor(private inventory: Inventory, private finds: () => string[] = () => []) {
    this.el = document.createElement('div');
    this.el.id = 'inventory';
  }

  render() {
    const inv = this.inventory;
    let html = `<div class="row"><span>Werkzeug</span><span>${inv.hasTool() ? 'in der Hand (B zum Abbauen)' : 'nicht dabei'}</span></div>`;
    for (const r of inv.list()) {
      html += `<div class="row"><span>${esc(resource(r.id).plural)}</span><span>${r.n}</span></div>`;
    }
    const finds = this.finds();
    html += '<h3>Fundstücke</h3>';
    html += finds.length ? `<ul>${finds.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '<p class="dim">Noch keine. Scannen und analysieren Sie Dinge in der Welt.</p>';
    html += '<p class="dim">K oder Esc schließt das Menü.</p>';
    this.el.innerHTML = html;
  }
}
