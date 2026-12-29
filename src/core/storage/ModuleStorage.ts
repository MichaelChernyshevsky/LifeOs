/** Namespaced asynchronous storage contract exposed by the Module API. */
export interface ModuleStorage<T> {
  get(key: string): Promise<T | null>;
  set(key: string, value: T): Promise<void>;
  remove(key: string): Promise<void>;
}

const DB_NAME = "lifeos-module-storage";
const STORE_NAME = "values";

type StorageRecord = { id: string; moduleId: string; key: string; value: unknown };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function recordId(moduleId: string, key: string) { return `${moduleId}:${key}`; }

export async function getModuleStorageSnapshot(moduleId: string): Promise<Record<string, string>> {
  const db = await openDatabase();
  const records = await new Promise<StorageRecord[]>((resolve, reject) => {
    const request = db.transaction(STORE_NAME).objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as StorageRecord[]);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return Object.fromEntries(records.filter((item) => item.moduleId === moduleId).map((item) => [item.key, String(item.value)]));
}

export async function setModuleStorageValue(moduleId: string, key: string, value: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ id: recordId(moduleId, key), moduleId, key, value } satisfies StorageRecord);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function removeModuleStorageValue(moduleId: string, key: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(recordId(moduleId, key));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function clearModuleStorage(moduleId: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if ((cursor.value as StorageRecord).moduleId === moduleId) cursor.delete();
      cursor.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
