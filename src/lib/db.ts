/**
 * NUZAZE — IndexedDB access.
 *
 * Two stores:
 *   `records` — encrypted documents, keyed by `${collection}:${id}`
 *   `meta`    — non-sensitive vault metadata (salt, verifier, schema version)
 *
 * A memory fallback keeps the app usable in restricted preview iframes
 * (where IndexedDB may be blocked); the UI surfaces that state explicitly.
 */

export type CollectionName =
  | 'sessions'
  | 'reports'
  | 'journal'
  | 'assistantMessages'
  | 'goals'
  | 'activities'
  | 'plans'
  | 'reminders'
  | 'events'
  | 'priestNotes'
  | 'checklists'
  | 'afterConfession'
  | 'reconciliations'
  | 'bookmarks'
  | 'bibleNotes'
  | 'bibleImports'
  | 'settings'
  | 'backups'
  | 'aiChats'
  | 'aiAnalyses'
  | 'aiReports'
  | 'aiReviews';

const DB_NAME = 'nuzaze';
const DB_VERSION = 1;
const RECORDS = 'records';
const META = 'meta';

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memoryRecords = new Map<string, unknown>();
const memoryMeta = new Map<string, unknown>();
let usingMemory = false;

export function isUsingMemoryFallback(): boolean {
  return usingMemory;
}

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      usingMemory = true;
      resolve(null);
      return;
    }
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(RECORDS)) db.createObjectStore(RECORDS);
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        usingMemory = true;
        resolve(null);
      };
      request.onblocked = () => {
        usingMemory = true;
        resolve(null);
      };
    } catch {
      usingMemory = true;
      resolve(null);
    }
  });
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function idbGet<T>(store: typeof RECORDS | typeof META, key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) {
    return (store === RECORDS ? memoryRecords : memoryMeta).get(key) as T | undefined;
  }
  const tx = db.transaction(store, 'readonly');
  return requestToPromise(tx.objectStore(store).get(key)) as Promise<T | undefined>;
}

export async function idbSet(store: typeof RECORDS | typeof META, key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) {
    (store === RECORDS ? memoryRecords : memoryMeta).set(key, value);
    return;
  }
  const tx = db.transaction(store, 'readwrite');
  await requestToPromise(tx.objectStore(store).put(value, key));
}

export async function idbDelete(store: typeof RECORDS | typeof META, key: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    (store === RECORDS ? memoryRecords : memoryMeta).delete(key);
    return;
  }
  const tx = db.transaction(store, 'readwrite');
  await requestToPromise(tx.objectStore(store).delete(key));
}

export async function idbKeys(store: typeof RECORDS | typeof META): Promise<string[]> {
  const db = await openDb();
  if (!db) {
    return [...(store === RECORDS ? memoryRecords : memoryMeta).keys()];
  }
  const tx = db.transaction(store, 'readonly');
  const keys = await requestToPromise(tx.objectStore(store).getAllKeys());
  return keys.map(String);
}

export async function idbClearStore(store: typeof RECORDS | typeof META): Promise<void> {
  const db = await openDb();
  if (!db) {
    (store === RECORDS ? memoryRecords : memoryMeta).clear();
    return;
  }
  const tx = db.transaction(store, 'readwrite');
  await requestToPromise(tx.objectStore(store).clear());
}

export async function idbClearAll(): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryRecords.clear();
    memoryMeta.clear();
    return;
  }
  await Promise.all(
    [RECORDS, META].map(async (store) => {
      const tx = db.transaction(store, 'readwrite');
      await requestToPromise(tx.objectStore(store).clear());
    }),
  );
}

export const recordKey = (collection: CollectionName, id: string) => `${collection}:${id}`;

export async function metaGet<T>(key: string): Promise<T | undefined> {
  return idbGet<T>(META, key);
}

export async function metaSet(key: string, value: unknown): Promise<void> {
  return idbSet(META, key, value);
}

export async function metaDelete(key: string): Promise<void> {
  return idbDelete(META, key);
}

/** Estimate of local storage usage in bytes (best-effort). */
export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) return null;
  try {
    const estimate = await navigator.storage.estimate();
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0 };
  } catch {
    return null;
  }
}
