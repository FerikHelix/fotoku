/**
 * Core IndexedDB Storage Layer for Fotoku.
 * 100% Local-First. Persists sessions, photo metadata, and binary image Blobs.
 */

const DB_NAME = 'fotoku_db';
const DB_VERSION = 1;

export const STORES = {
  SESSIONS: 'sessions',
  PHOTOS: 'photos',
  SETTINGS: 'settings',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function getDb(): Promise<IDBDatabase> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IndexedDB is only accessible in browser environments.'));
  }

  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // 1. SESSIONS store
      if (!db.objectStoreNames.contains(STORES.SESSIONS)) {
        const sessionStore = db.createObjectStore(STORES.SESSIONS, { keyPath: 'id' });
        sessionStore.createIndex('createdAt', 'createdAt', { unique: false });
        sessionStore.createIndex('status', 'status', { unique: false });
        sessionStore.createIndex('customerName', 'customerName', { unique: false });
      }

      // 2. PHOTOS store
      if (!db.objectStoreNames.contains(STORES.PHOTOS)) {
        const photoStore = db.createObjectStore(STORES.PHOTOS, { keyPath: 'id' });
        photoStore.createIndex('sessionId', 'sessionId', { unique: false });
        photoStore.createIndex('createdAt', 'createdAt', { unique: false });
      }

      // 3. SETTINGS store
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      reject(request.error || new Error('Failed to open IndexedDB database.'));
      dbPromise = null;
    };
  });

  return dbPromise;
}

/**
 * Perform a transaction with automatic promise resolution
 */
export async function withTransaction<T>(
  storeName: string,
  mode: IDBTransactionMode,
  callback: (store: IDBObjectStore) => Promise<T> | T
): Promise<T> {
  const db = await getDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);

    let result: Promise<T> | T;
    try {
      result = callback(store);
    } catch (err) {
      reject(err);
      return;
    }

    tx.oncomplete = () => {
      Promise.resolve(result).then(resolve, reject);
    };

    tx.onerror = () => {
      reject(tx.error || new Error(`Transaction on ${storeName} failed.`));
    };

    tx.onabort = () => {
      reject(tx.error || new Error(`Transaction on ${storeName} was aborted.`));
    };
  });
}
