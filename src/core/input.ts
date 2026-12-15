// Keyboard and mouse. The game asks for actions (core/keys.ts), and the key map says which key answers each one, so
// the player's own keys work everywhere. Keys are read by physical position (KeyboardEvent.code), so WASD works on
// every layout. Mouse movement counts only while the pointer is locked to the canvas.
import type { Keymap } from './keys';

export class Input {
  private down = new Set<string>();
  private hits = new Set<string>();
  private dx = 0;
  private dy = 0;
  private wheelY = 0;

  constructor(private canvas: HTMLCanvasElement, readonly keys: Keymap) {
    addEventListener('keydown', (e) => {
      // keys with a default action in the browser are kept from it while playing; Cmd combinations never
      if (e.metaKey) return;
      // (arrow keys would scroll the page; a text field of the menu, a renamed entry, keeps its keys)
      const field = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (!field && (e.code === 'Tab' || e.code === 'Space' || e.code === 'F2' || e.code.startsWith('Arrow'))) e.preventDefault();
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

  /** the action's key (or one of its fixed keys) is held */
  held(action: string): boolean {
    return this.keys.codes(action).some((c) => this.down.has(c));
  }

  /** -1, 0 or 1 from two actions, e.g. axis('zurueck', 'vor') */
  axis(minus: string, plus: string): number {
    return (this.held(plus) ? 1 : 0) - (this.held(minus) ? 1 : 0);
  }

  /** pressed since the last call to endFrame */
  hit(action: string): boolean {
    return this.keys.codes(action).some((c) => this.hits.has(c));
  }

  /** a key that is not an action (Escape, F2): pressed since the last call to endFrame */
  hitKey(code: string): boolean {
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
