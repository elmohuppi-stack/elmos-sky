// The save game (TECHNICAL_ARCHITECTURE, section 7): documents in IndexedDB, one per key, each with the
// saveVersion it was written with. Here the codex only; more follows with inventory and the rest. No DOM
// beyond IndexedDB itself: without it (old browsers, private windows) nothing is saved and the game goes on.
export const SAVE_VERSION = 1;

const DB = 'frontier', STORE = 'spiel';

export interface CodexSave {
  saveVersion: number;
  /** entry ids in the order they were learnt */
  known: string[];
}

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
  if (!d || typeof d !== 'object' || d.saveVersion > SAVE_VERSION || !Array.isArray(d.known)) return null;
  return d;
}

/** writes the codex; a failure is silent: the game does not stop for a save */
export async function saveCodex(known: string[]): Promise<void> {
  const doc: CodexSave = { saveVersion: SAVE_VERSION, known: [...known] };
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
