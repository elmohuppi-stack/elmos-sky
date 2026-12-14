// The controls on the start screen (also the pause screen): one card with a main view (title, start, the
// button to the controls) and the controls in tabs (on foot, ship, space, scan and codex, settings). Clicks in
// the controls do not start or resume the game (main.ts starts it on a click on the card).
import { ACTIONS, keyName, type Keymap } from '../core/keys';

const q = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/**
 * the key cells of the controls show the player's keys: data-keys="links,rechts|hoch" is the actions of a cell, the
 * groups separated by | (shown with a dot), the actions of a group by a comma (shown with a slash). The arrow keys
 * always answer too; the text of the settings says so.
 */
export function labelKeys(keys: Keymap) {
  for (const td of document.querySelectorAll<HTMLElement>('[data-keys]')) {
    const groups = td.dataset.keys!.split('|').map((g) => g.split(',').map((id) => {
      const a = ACTIONS.find((x) => x.id === id);
      return a ? keyName(keys.key(a.id)) : '?';
    }).join(' / '));
    td.textContent = groups.join(' · ');
  }
}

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

/** the tabs of the controls: one panel at a time */
export function showTab(name: string) {
  for (const t of document.querySelectorAll<HTMLElement>('#guide .tab')) t.setAttribute('aria-selected', String(t.dataset.tab === name));
  for (const p of document.querySelectorAll<HTMLElement>('#guide .panel')) p.hidden = p.dataset.panel !== name;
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
  for (const t of document.querySelectorAll<HTMLElement>('#guide .tab')) {
    t.addEventListener('click', (e) => {
      e.stopPropagation();
      showTab(t.dataset.tab!);
    });
  }
  // a click anywhere in the controls (the settings too) must not start the game
  q('guide').addEventListener('click', (e) => e.stopPropagation());
}
