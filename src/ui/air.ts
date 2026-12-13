// The air under water (Phase 5b): a big countdown in the middle of the screen while the head is under the surface.
// Below 10 s it turns amber, below 5 s red with a warning to surface. No DOM logic beyond this element.

export class AirGauge {
  private readonly el: HTMLDivElement;
  private readonly sec: HTMLDivElement;
  private readonly bar: HTMLElement;
  private readonly warn: HTMLDivElement;
  private shown = false;
  private last = -1;

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'air';
    this.el.className = 'hidden';
    this.el.innerHTML = '<div class="label">Luft unter Wasser</div><div class="sec">0</div>'
      + '<div class="bar"><i></i></div><div class="warn">Achtung: gleich keine Luft mehr. Bitte auftauchen!</div>';
    parent.appendChild(this.el);
    this.sec = this.el.querySelector('.sec') as HTMLDivElement;
    this.bar = this.el.querySelector('.bar i') as HTMLElement;
    this.warn = this.el.querySelector('.warn') as HTMLDivElement;
  }

  /** the seconds left in the tick when the number changes (for a sound), or -1 */
  update(visible: boolean, air: number, max: number): number {
    if (visible !== this.shown) {
      this.shown = visible;
      this.el.classList.toggle('hidden', !visible);
      if (!visible) this.last = -1;
    }
    if (!visible) return -1;
    const s = Math.max(0, Math.ceil(air));
    const frac = Math.max(0, Math.min(1, air / max));
    if (s !== this.last) {
      this.last = s;
      this.sec.textContent = `${s} s`;
    }
    this.bar.style.width = `${(frac * 100).toFixed(1)}%`;
    this.el.classList.toggle('crit', air <= 5);
    this.el.classList.toggle('low', air > 5 && air <= 10);
    this.warn.style.display = air <= 5 ? 'block' : 'none';
    return air <= 5 ? s : -1;
  }
}
