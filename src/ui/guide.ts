// The settings on the start screen: one card with a main view (title, start, the
// button to the settings) and the settings (sound, graphics, keys). Once the game has started, the settings move to the
// menu's game tab (main.ts, ui/menu.ts); the start screen is then not shown again. Clicks in the settings
// do not start the game (main.ts starts it on a click on the card).
const q = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** shows the controls instead of the main view of the start screen */
export function openGuide() {
  q('start-main').hidden = true;
  q('guide').hidden = false;
}

/** back to the main view of the start screen */
export function closeGuide() {
  q('guide').hidden = true;
  q('start-main').hidden = false;
}

/** wires the buttons and tabs; it is the only place that handles their clicks */
export function initGuide() {
  q('open-guide').addEventListener('click', (e) => {
    e.stopPropagation();
    openGuide();
  });
  q('close-guide').addEventListener('click', (e) => {
    e.stopPropagation();
    closeGuide();
  });
  // a click anywhere in the controls (the settings too) must not start the game
  q('guide').addEventListener('click', (e) => e.stopPropagation());
}
