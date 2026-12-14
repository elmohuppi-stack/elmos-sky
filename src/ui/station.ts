// The research station on screen (I, in the ship when landed): its blueprints, what each costs and what the
// inventory carries. A build button pays at once. A plain panel over the game; while it is open the game takes no
// keys but I and Esc (main.ts).
import { RESOURCES, resource, type ResourceId } from '../data/resources';
import type { Inventory } from '../systems/inventory';
import type { Research } from '../systems/research';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class StationView {
  readonly el: HTMLDivElement;
  private card: HTMLDivElement;
  open = false;
  private note = '';

  constructor(parent: HTMLElement, private research: Research, private inventory: Inventory, private onBuild: (id: string) => void) {
    this.el = document.createElement('div');
    this.el.id = 'station';
    this.el.className = 'hidden';
    this.card = document.createElement('div');
    this.card.className = 'station-card';
    this.el.append(this.card);
    parent.append(this.el);
    this.card.addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-build]')?.dataset.build;
      if (!id) return;
      this.onBuild(id);
    });
    const style = document.createElement('style');
    style.textContent = `
      #station { position: fixed; inset: 0; display: grid; place-items: center; background: rgba(5, 10, 18, 0.5); pointer-events: none; }
      #station .station-card { pointer-events: auto; width: min(40rem, calc(100vw - 2rem)); max-height: 82vh; box-sizing: border-box; overflow: auto; padding: 1.4rem 1.8rem; background: var(--panel); border: 1px solid var(--line); border-radius: 14px; font-size: 0.9rem; line-height: 1.45; }
      #station h2 { margin: 0 0 0.4rem; letter-spacing: 0.08em; }
      #station .dim { color: var(--dim); }
      #station .bp { padding: 0.6rem 0.8rem; margin-top: 0.6rem; border: 1px solid var(--line); border-radius: 8px; }
      #station .bp .title { font-weight: 600; }
      #station .bp p { margin: 0.2rem 0; }
      #station .bp button { margin-top: 0.3rem; padding: 0.3rem 0.8rem; font: inherit; color: var(--accent); background: transparent; border: 1px solid var(--accent); border-radius: 6px; cursor: pointer; }
      #station .bp button:disabled { color: var(--dim); border-color: var(--line); cursor: default; }
      #station .short { color: #ff8f80; }
    `;
    this.el.append(style);
  }

  toggle(on = !this.open) {
    this.open = on;
    this.el.classList.toggle('hidden', !on);
    if (on) this.render();
  }

  /** a message under the list, e.g. after a build */
  say(text: string) {
    this.note = text;
    if (this.open) this.render();
  }

  render() {
    let html = '<h2>Forschungsstation</h2><p class="dim">Baupläne bezahlen sich direkt aus dem Inventar. Die Station ist im Schiff, nur bei gelandetem Schiff nutzbar.</p>';
    for (const b of this.research.all) {
      const done = this.research.has(b.id);
      const costs = Object.entries(b.cost) as [ResourceId, number][];
      const lines = costs.map(([id, n]) => {
        const have = this.inventory.count(id);
        return `<span class="${have >= n ? '' : 'short'}">${resource(id).plural} ${have}/${n}</span>`;
      }).join(' · ');
      const locked = !this.research.ready(b);
      const action = done
        ? '<span class="dim">gebaut</span>'
        : `<button data-build="${esc(b.id)}"${this.research.affordable(b, this.inventory) && !locked ? '' : ' disabled'}>${locked ? (b.needsEntry ? 'Erst den Fund machen' : 'Erst das Vorherige bauen') : 'Bauen'}</button>`;
      html += `<div class="bp"><div class="title">${esc(b.name)}</div><p>${esc(b.text)}</p><p class="dim">Kosten: ${lines}</p>${action}</div>`;
    }
    html += `<p class="dim">Im Inventar: ${RESOURCES.map((r) => `${r.plural} ${this.inventory.count(r.id)}`).join(' · ')}</p>`;
    if (this.note) html += `<p>${esc(this.note)}</p>`;
    html += '<p class="dim">I oder Esc schließt die Station.</p>';
    this.card.innerHTML = html;
  }
}
