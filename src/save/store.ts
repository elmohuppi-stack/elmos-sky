// The save game (TECHNICAL_ARCHITECTURE, section 7): documents in IndexedDB, one per key, each with the
// saveVersion it was written with. Here the codex only; more follows with inventory and the rest. No DOM
// beyond IndexedDB itself: without it (old browsers, private windows) nothing is saved and the game goes on.
export const SAVE_VERSION = 2;

import type { CodexState } from '../systems/codex';
import type { InventoryState } from '../systems/inventory';

/** the inventory's own version: its document (key 'inventar') is written with this */
const INVENTORY_VERSION = 1;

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

/** the inventory as last saved, or null (nothing saved yet, or saved by a newer version) */
export async function loadInventory(): Promise<InventoryState | null> {
  const d = await run<InventoryState>('readonly', (s) => s.get('inventar'));
  if (!d || typeof d !== 'object' || d.saveVersion > INVENTORY_VERSION) return null;
  return d;
}

/** writes the inventory; a failure is silent, as for the codex */
export async function saveInventory(state: InventoryState): Promise<void> {
  await open().then(
    (db) =>
      new Promise<void>((resolve) => {
        if (!db) return resolve();
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(state, 'inventar');
        tx.oncomplete = tx.onerror = tx.onabort = () => {
          db.close();
          resolve();
        };
      }),
  );
}
