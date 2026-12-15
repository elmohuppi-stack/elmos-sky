// The save game (TECHNICAL_ARCHITECTURE, section 7): documents in IndexedDB, one per key, each with the
// saveVersion it was written with. Here the codex only; more follows with inventory and the rest. No DOM
// beyond IndexedDB itself: without it (old browsers, private windows) nothing is saved and the game goes on.
export const SAVE_VERSION = 2;

import type { CodexState } from '../systems/codex';
import type { InventoryState } from '../systems/inventory';
import type { ResearchState } from '../systems/research';
import type { ModulesState } from '../systems/modules';
import type { MapKnowState } from '../systems/mapknow';

/** the versions of the inventory and the research documents */
const RESEARCH_VERSION = 1;

const INVENTORY_VERSION = 2;

/** the empty deposits as last saved (Phase 5): version 1 is the first */
const DEPOSITS_VERSION = 1;

/** the functional modules as placed (Phase 6) */
const MODULES_VERSION = 1;

/** what the planet map may show: seen cells and found deposits (Plan 2.1); older saves have none, all is fog */
const MAPKNOW_VERSION = 1;

const DB = 'frontier', STORE = 'spiel';

/** the codex as saved (version 1 had only the ids, see Codex.restore) */
export type CodexSave = CodexState | { saveVersion: number; known: string[] };

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

function run<T>(mode: IDBTransactionMode, make: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  return open().then(
    (db) =>
      new Promise<T | null>((resolve) => {
        if (!db) return resolve(null);
        const tx = db.transaction(STORE, mode);
        const req = make(tx.objectStore(STORE));
        tx.oncomplete = () => {
          db.close();
          resolve(req.result ?? null);
        };
        tx.onerror = tx.onabort = () => {
          db.close();
          resolve(null);
        };
      }),
  );
}

/** the codex as last saved, or null (nothing saved yet, or saved by a newer version) */
export async function loadCodex(): Promise<CodexSave | null> {
  const d = await run<CodexSave>('readonly', (s) => s.get('codex'));
  if (!d || typeof d !== 'object' || d.saveVersion > SAVE_VERSION) return null;
  return d;
}

/** writes the codex; a failure is silent: the game does not stop for a save */
export async function saveCodex(state: CodexState): Promise<void> {
  const doc = state;
  await open().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve();
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(doc, 'codex');
        tx.oncomplete = tx.onerror = tx.onabort = () => {
          db.close();
          resolve();
        };
      }),
  );
}

/** a document of the save game as last saved, or null (nothing saved yet, or saved by a newer version) */
async function loadDoc<T extends { saveVersion: number }>(key: string, version: number): Promise<T | null> {
  const d = await run<T>('readonly', (s) => s.get(key));
  if (!d || typeof d !== 'object' || d.saveVersion > version) return null;
  return d;
}

/** writes a document; a failure is silent: the game does not stop for a save */
async function saveDoc(key: string, doc: object): Promise<void> {
  await open().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve();
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(doc, key);
        tx.oncomplete = tx.onerror = tx.onabort = () => {
          db.close();
          resolve();
        };
      }),
  );
}

/** the inventory as last saved */
export const loadInventory = () => loadDoc<InventoryState>('inventar', INVENTORY_VERSION);
export const saveInventory = (state: InventoryState) => saveDoc('inventar', state);

/** deletes the whole save game (Neu beginnen); a failure is silent, the page reloads anyway */
export async function clearSave(): Promise<void> {
  await open().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve();
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).clear();
        tx.oncomplete = tx.onerror = tx.onabort = () => {
          db.close();
          resolve();
        };
      }),
  );
}

/** the deposits that are empty, with the time they are ready again (src/world/deposits.ts) */
export interface DepositsState {
  saveVersion: number;
  /** deposit id -> epoch milliseconds when it is ready again */
  ready: Record<string, number>;
}
export const loadDeposits = () => loadDoc<DepositsState>('vorkommen', DEPOSITS_VERSION);
export const saveDeposits = (state: DepositsState) => saveDoc('vorkommen', state);

/** the research station's blueprints as last saved */
export const loadResearch = () => loadDoc<ResearchState>('forschung', RESEARCH_VERSION);
export const saveResearch = (state: ResearchState) => saveDoc('forschung', state);

/** the functional modules as last placed (Phase 6, systems/modules.ts) */
export const loadModules = () => loadDoc<ModulesState>('module', MODULES_VERSION);
export const saveModules = (state: ModulesState) => saveDoc('module', state);

/** the planet map's knowledge as last saved (Plan 2.1, systems/mapknow.ts) */
export const loadMapKnow = () => loadDoc<MapKnowState>('karte', MAPKNOW_VERSION);
export const saveMapKnow = (state: MapKnowState) => saveDoc('karte', state);
