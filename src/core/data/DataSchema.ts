export type LocalStorageDataStore = { type: "localStorage"; key: string };
export type IndexedDbDataStore = { type: "indexedDB"; database: string; store: string; keyPath: string };
export type PackageDataSchema = { moduleId: string; version: number; stores: Array<LocalStorageDataStore | IndexedDbDataStore> };
export function isPackageDataSchema(value: unknown, moduleId: string): value is PackageDataSchema {
  if (!value || typeof value !== "object") return false;
  const schema = value as PackageDataSchema;
  return schema.moduleId === moduleId && Number.isInteger(schema.version) && schema.version > 0 && Array.isArray(schema.stores) && schema.stores.every(store => {
    if (store?.type === "localStorage") return typeof store.key === "string" && store.key.length > 0;
    if (store?.type === "indexedDB") return typeof store.database === "string" && store.database.length > 0 && typeof store.store === "string" && store.store.length > 0 && typeof store.keyPath === "string" && store.keyPath.length > 0;
    return false;
  });
}
