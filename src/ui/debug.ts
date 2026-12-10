// Debug panel (F2, hidden at the start): frame time, chunks, position, and values to tune while playing. Plain DOM, no framework.
// Clicking needs a free mouse: press Esc first, which pauses the game.

export interface Slider {
  label: string;
  get(): number;
  set(v: number): void;
  min: number;
  max: number;
  step: number;
}

export interface Choice {
  label: string;
  options: { label: string; value: number }[];
  get(): number;
  set(v: number): void;
}

export class DebugPanel {
  readonly el: HTMLElement;
  private info: HTMLElement;
  private times: number[] = [];

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'debug hidden';
    this.el.innerHTML = '<div class="debug-title">Debug <span>F2</span></div>';
    this.info = document.createElement('pre');
    this.el.append(this.info);
    parent.append(this.el);
  }

  toggle() {
    this.el.classList.toggle('hidden');
  }

  get visible() {
    return !this.el.classList.contains('hidden');
  }

  slider(s: Slider) {
    const row = document.createElement('label');
    row.className = 'debug-row';
    const name = document.createElement('span');
    const input = document.createElement('input');
    const value = document.createElement('output');
    input.type = 'range';
    input.min = String(s.min);
    input.max = String(s.max);
    input.step = String(s.step);
    input.value = String(s.get());
    name.textContent = s.label;
    value.textContent = String(s.get());
    input.addEventListener('input', () => {
      s.set(Number(input.value));
      value.textContent = input.value;
    });
    row.append(name, input, value);
    this.el.append(row);
  }

  choice(c: Choice) {
    const row = document.createElement('label');
    row.className = 'debug-row';
    const name = document.createElement('span');
    name.textContent = c.label;
    const select = document.createElement('select');
    for (const o of c.options) {
      const opt = document.createElement('option');
      opt.value = String(o.value);
      opt.textContent = o.label;
      opt.selected = o.value === c.get();
      select.append(opt);
    }
    select.addEventListener('change', () => c.set(Number(select.value)));
    row.append(name, select);
    this.el.append(row);
  }

  button(label: string, run: () => void) {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', run);
    this.el.append(b);
  }

  /** time of the last frame in ms */
  frame(ms: number) {
    this.times.push(ms);
    if (this.times.length > 240) this.times.shift();
  }

  /** typical frame time and the slowest 5 %, ms */
  frameStats(): { median: number; p95: number; fps: number } {
    if (!this.times.length) return { median: 0, p95: 0, fps: 0 };
    const s = [...this.times].sort((a, b) => a - b);
    const median = s[Math.floor(s.length / 2)], p95 = s[Math.floor(s.length * 0.95)];
    const avg = this.times.reduce((a, b) => a + b, 0) / this.times.length;
    return { median, p95, fps: 1000 / avg };
  }

  show(lines: string[]) {
    if (this.visible) this.info.textContent = lines.join('\n');
  }
}
