import { getInstalledPackage, readInstalledPackage } from "../extensions/installedPackages";
import { getDevelopmentExtension } from "../extensions/developmentRegistry";
import { clearModuleStorage, getModuleStorageSnapshot, setModuleStorageValue } from "../storage/ModuleStorage";
import { isPackageDataSchema, type PackageDataSchema } from "./DataSchema";

const developmentSchemas = import.meta.glob<PackageDataSchema>("../../../packages/*/data/schema.json", { eager: true, import: "default" });
function getDevelopmentSchema(moduleId: string) { const path = Object.keys(developmentSchemas).find(item => item.endsWith(`/packages/${moduleId}/data/schema.json`)); return path ? developmentSchemas[path] : undefined; }
async function resolveSchema(moduleId: string): Promise<{ schema?: PackageDataSchema; installed: boolean }> {
  const installed = await getInstalledPackage(moduleId);
  if (installed && installed.managedByApp !== true) {
    const loaded = await readInstalledPackage(moduleId);
    if (loaded.dataSchema === undefined) return { installed: true };
    if (!isPackageDataSchema(loaded.dataSchema, moduleId)) throw new Error(`Пакет «${moduleId}» содержит некорректную data/schema.json.`);
    return { schema: loaded.dataSchema, installed: true };
  }
  if (!getDevelopmentExtension(moduleId)) throw new Error(`Пакет «${moduleId}» не найден.`);
  const schema = getDevelopmentSchema(moduleId);
  if (!isPackageDataSchema(schema, moduleId)) throw new Error(`Пакет «${moduleId}» не содержит корректную data/schema.json.`);
  return { schema, installed: false };
}
function openDataDatabase(database: string, store: string, keyPath: string): Promise<IDBDatabase> {
  return new Promise((resolve,reject)=>{const request=indexedDB.open(database,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(store))request.result.createObjectStore(store,{keyPath});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
}
async function readIndexedStore(database: string, store: string, keyPath: string) { const db=await openDataDatabase(database,store,keyPath);const value=await new Promise<unknown[]>((resolve,reject)=>{const req=db.transaction(store).objectStore(store).getAll();req.onsuccess=()=>resolve(req.result as unknown[]);req.onerror=()=>reject(req.error);});db.close();return value; }
async function writeIndexedStore(database: string, store: string, keyPath: string, raw: string | null) { const db=await openDataDatabase(database,store,keyPath);await new Promise<void>((resolve,reject)=>{const tx=db.transaction(store,"readwrite"),objectStore=tx.objectStore(store);objectStore.clear();if(raw){const values=JSON.parse(raw);if(!Array.isArray(values))throw new Error(`Данные ${database}/${store} должны быть массивом.`);for(const value of values){if(!value||typeof value!=="object"||!(keyPath in value))throw new Error(`Некорректная запись в ${database}/${store}.`);objectStore.put(value);}}tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});db.close(); }

export async function exportPackageData(moduleId: string) {
  const { schema, installed } = await resolveSchema(moduleId); const snapshot=installed?await getModuleStorageSnapshot(moduleId):null; const stores:Record<string,string|null>={};
  if(schema) for(const item of schema.stores){
    if(item.type==="localStorage") stores[item.key]=installed?snapshot?.[item.key]??null:localStorage.getItem(item.key);
    else stores[`${item.database}/${item.store}`]=JSON.stringify(await readIndexedStore(item.database,item.store,item.keyPath));
  }
  else if(snapshot) Object.assign(stores,snapshot);
  return {data:{schemaVersion:schema?.version??0,stores},settings:null,styles:null};
}

export async function importPackageData(moduleId: string, value: unknown): Promise<void> {
  const {schema,installed}=await resolveSchema(moduleId);if(!value||typeof value!=="object")throw new Error(`Некорректные данные пакета «${moduleId}».`);
  const envelope=value as {data?:{schemaVersion?:unknown;stores?:unknown;pages?:unknown}};const data=envelope.data&&typeof envelope.data==="object"?envelope.data:value as {schemaVersion?:unknown;stores?:unknown;pages?:unknown};
  // Migrate old Notion backups { pages: [...] } into the new unified storage schema.
  if(moduleId==="notion"&&Array.isArray(data.pages)){if(data.pages.some(page=>!page||typeof page!=="object"||typeof (page as {id?:unknown}).id!=="string"))throw new Error("Резервная копия Notion содержит некорректные страницы.");const local=schema?.stores.find(x=>x.type==="localStorage"&&x.key==="lifeos:notion:pages");if(local&&local.type==="localStorage"){const raw=JSON.stringify(data.pages);if(installed){const snapshot=await getModuleStorageSnapshot(moduleId);await clearModuleStorage(moduleId);for(const [key,v] of Object.entries(snapshot))if(key!==local.key)await setModuleStorageValue(moduleId,key,v);await setModuleStorageValue(moduleId,local.key,raw);}else localStorage.setItem(local.key,raw);window.dispatchEvent(new Event(`lifeos:${moduleId}-updated`));return;}}
  if(!data.stores||typeof data.stores!=="object"||Array.isArray(data.stores))throw new Error(`Структура данных пакета «${moduleId}» не поддерживается.`);const incoming=data.stores as Record<string,unknown>;
  if(installed&&!schema&&data.schemaVersion===0){if(Object.keys(incoming).some(key=>key.length>256||(incoming[key]!==null&&typeof incoming[key]!=="string")))throw new Error(`Резервная копия пакета «${moduleId}» содержит недопустимые ключи.`);await clearModuleStorage(moduleId);for(const [key,stored] of Object.entries(incoming))if(typeof stored==="string")await setModuleStorageValue(moduleId,key,stored);return;}
  if(!schema||data.schemaVersion!==schema.version)throw new Error(`Версия данных пакета «${moduleId}» не поддерживается.`);
  const allowed=new Set(schema.stores.map(item=>item.type==="localStorage"?item.key:`${item.database}/${item.store}`));
  if(Object.keys(incoming).some(key=>!allowed.has(key))||[...allowed].some(key=>incoming[key]!==null&&typeof incoming[key]!=="string"))throw new Error(`Резервная копия пакета «${moduleId}» не соответствует его схеме.`);
  for(const item of schema.stores)if(item.type==="indexedDB"){const raw=incoming[`${item.database}/${item.store}`] as string|null;if(raw!==null){let rows:unknown;try{rows=JSON.parse(raw);}catch{throw new Error(`Резервная копия содержит некорректный JSON для ${item.store}.`);}if(!Array.isArray(rows)||rows.some(row=>!row||typeof row!=="object"||!(item.keyPath in row)))throw new Error(`Резервная копия содержит некорректные записи ${item.store}.`);}}
  if(installed)await clearModuleStorage(moduleId);
  for(const item of schema.stores){const key=item.type==="localStorage"?item.key:`${item.database}/${item.store}`;const stored=incoming[key] as string|null;if(item.type==="localStorage"){if(installed){if(stored!==null)await setModuleStorageValue(moduleId,item.key,stored);}else if(stored===null)localStorage.removeItem(item.key);else localStorage.setItem(item.key,stored);}else await writeIndexedStore(item.database,item.store,item.keyPath,stored);}
  if(installed)window.dispatchEvent(new CustomEvent("lifeos:module-storage-changed",{detail:{moduleId,snapshot:true}}));
  window.dispatchEvent(new Event(`lifeos:${moduleId}-updated`));
}

export async function resetPackageData(moduleId: string): Promise<void> {
  const {schema,installed}=await resolveSchema(moduleId);if(installed)await clearModuleStorage(moduleId);
  if(schema)for(const item of schema.stores){if(item.type==="localStorage"){if(!installed)localStorage.removeItem(item.key);}else await writeIndexedStore(item.database,item.store,item.keyPath,null);}
  if(installed)window.dispatchEvent(new CustomEvent("lifeos:module-storage-changed",{detail:{moduleId,snapshot:true}}));
  window.dispatchEvent(new Event(`lifeos:${moduleId}-updated`));
}
