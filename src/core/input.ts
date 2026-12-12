// Keyboard and mouse. Keys by physical position (KeyboardEvent.code), so WASD works on every layout.
// Mouse movement counts only while the pointer is locked to the canvas.

export class Input {
  private down = new Set<string>();
  private hits = new Set<string>();
  private dx = 0;
  private dy = 0;
  private wheelY = 0;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      // keys with a default action in the browser are kept from it while playing; Cmd combinations never
      if (e.metaKey) return;
      // (arrow keys would scroll the page)
      if (e.code === 'Tab' || e.code === 'Space' || e.code === 'F2' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.hits.add(e.code);
      this.down.add(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    addEventListener('blur', () => this.down.clear());
    addEventListener('wheel', (e) => {
      if (document.pointerLockElement === this.canvas) this.wheelY += e.deltaY;
    }, { passive: true });
    // mouse buttons while locked, as 'Mouse0', 'Mouse2' (the system map picks with a click)
    addEventListener('mousedown', (e) => {
      if (document.pointerLockElement !== this.canvas) return;
      this.hits.add(`Mouse${e.button}`);
    });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.canvas) return;
      this.dx += e.movementX;
      this.dy += e.movementY;
    });
  }

  held(code: string): boolean {
    return this.down.has(code);
  }

  /** any of these keys held */
  any(...codes: string[]): boolean {
    return codes.some((c) => this.down.has(c));
  }

  /** -1, 0 or 1 from two groups of keys, e.g. axis(['KeyS', 'ArrowDown'], ['KeyW', 'ArrowUp']) */
  axis(minus: string[], plus: string[]): number {
    return (this.any(...plus) ? 1 : 0) - (this.any(...minus) ? 1 : 0);
  }

  /** pressed since the last call to endFrame */
  hit(code: string): boolean {
    return this.hits.has(code);
  }

  /** mouse movement since the last call, in pixels */
  mouse(): { dx: number; dy: number } {
    const m = { dx: this.dx, dy: this.dy };
    this.dx = this.dy = 0;
    return m;
  }

  /** wheel scrolling since the last call, pixels */
  wheel(): number {
    const w = this.wheelY;
    this.wheelY = 0;
    return w;
  }

  endFrame() {
    this.hits.clear();
  }
}
