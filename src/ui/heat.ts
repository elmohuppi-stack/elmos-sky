// The heat shield on Dorn by day (Phase 6) and the cold shield on Glas (Phase 7): a bar under the air gauge's place,
// shown while the shield is down. The same bar serves both; setLabel names it.
// It warns when it runs out, like the air under water. No logic beyond the element.

export class HeatGauge {
  private readonly el: HTMLDivElement;
  private readonly bar: HTMLElement;
  private readonly label: HTMLElement;
  private shown = false;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'heat';
    this.el.className = 'hidden';
    this.el.innerHTML = '<div class="label">Hitze</div><div class="bar"><i></i></div>';
    parent.appendChild(this.el);
    this.bar = this.el.querySelector('.bar i') as HTMLElement;
    this.label = this.el.querySelector('.label') as HTMLElement;
  }

  /** the name over the bar: Hitze on Dorn, Kälte on Glas (the same bar for both) */
  setLabel(text: string) {
    if (this.label.textContent !== text) this.label.textContent = text;
  }

  /** shows the bar while the shield is below full, or while exposed; frac is left / max */
  update(visible: boolean, frac: number, exposed: boolean) {
    if (visible !== this.shown) {
      this.shown = visible;
      this.el.classList.toggle('hidden', !visible);
    }
    if (!visible) return;
    this.bar.style.width = `${(Math.max(0, Math.min(1, frac)) * 100).toFixed(1)}%`;
    this.el.classList.toggle('crit', exposed && frac <= 0.25);
  }
}
