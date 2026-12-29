const DB_NAME = "lifeos-workspace";
const DB_VERSION = 1;
const ACTIVITY_STORE = "activity";
const RELATION_STORE = "relations";
const AUTOMATION_STORE = "automations";

export type ActivityRecord = {
  id: string;
  type: string;
  source: string;
  title: string;
  description?: string;
  createdAt: number;
  metadata?: Record<string, unknown>;
};

export type EntityReference = {
  packageId: string;
  entityType: string;
  entityId: string;
  label: string;
};

export type EntityRelation = {
  id: string;
  from: EntityReference;
  to: EntityReference;
  relationType: string;
  createdAt: number;
};

export type AutomationRule = {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  action: "activity" | "notification";
  message: string;
  createdAt: number;
  updatedAt: number;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(ACTIVITY_STORE)) db.createObjectStore(ACTIVITY_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(RELATION_STORE)) db.createObjectStore(RELATION_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(AUTOMATION_STORE)) db.createObjectStore(AUTOMATION_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Не удалось открыть хранилище LifeOS."));
  });
}

async function requestValue<T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const request = action(transaction.objectStore(storeName));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Ошибка хранилища LifeOS."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Операция отменена."));
    });
  } finally {
    db.close();
  }
}

function makeId(prefix: string): string {
  return `${prefix}_${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`}`;
}

export async function addActivity(input: Omit<ActivityRecord, "id" | "createdAt"> & { createdAt?: number }): Promise<ActivityRecord> {
  const record: ActivityRecord = { ...input, id: makeId("activity"), createdAt: input.createdAt ?? Date.now() };
  await requestValue(ACTIVITY_STORE, "readwrite", (store) => store.put(record));
  return record;
}

export async function getActivity(limit = 100): Promise<ActivityRecord[]> {
  const records = await requestValue<ActivityRecord[]>(ACTIVITY_STORE, "readonly", (store) => store.getAll());
  return records.sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
}

export async function clearActivity(): Promise<void> {
  await requestValue(ACTIVITY_STORE, "readwrite", (store) => store.clear());
}

export async function addRelation(input: Omit<EntityRelation, "id" | "createdAt">): Promise<EntityRelation> {
  if (input.from.packageId === input.to.packageId && input.from.entityId === input.to.entityId) throw new Error("Нельзя связать объект с самим собой.");
  const relation: EntityRelation = { ...input, id: makeId("relation"), createdAt: Date.now() };
  await requestValue(RELATION_STORE, "readwrite", (store) => store.put(relation));
  return relation;
}

export async function getRelations(): Promise<EntityRelation[]> {
  const relations = await requestValue<EntityRelation[]>(RELATION_STORE, "readonly", (store) => store.getAll());
  return relations.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteRelation(id: string): Promise<void> {
  await requestValue(RELATION_STORE, "readwrite", (store) => store.delete(id));
}

export async function saveAutomation(rule: AutomationRule): Promise<void> {
  await requestValue(AUTOMATION_STORE, "readwrite", (store) => store.put(rule));
}

export async function getAutomations(): Promise<AutomationRule[]> {
  const rules = await requestValue<AutomationRule[]>(AUTOMATION_STORE, "readonly", (store) => store.getAll());
  return rules.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteAutomation(id: string): Promise<void> {
  await requestValue(AUTOMATION_STORE, "readwrite", (store) => store.delete(id));
}

export async function setAutomationEnabled(id: string, enabled: boolean): Promise<void> {
  const rules = await getAutomations();
  const rule = rules.find((item) => item.id === id);
  if (!rule) return;
  await saveAutomation({ ...rule, enabled, updatedAt: Date.now() });
}

/** Records changes already announced by existing packages without modifying their storage formats. */
export function startActivityTracking(): () => void {
  const packageNames: Record<string, string> = {
    tasks: "Задачи", timer: "Таймер", sport: "Спорт", economy: "Экономика",
    notion: "Notion", transport: "Транспорт", blyadki: "Blyadki",
  };
  const listeners: Array<[string, EventListener]> = [];
  Object.entries(packageNames).forEach(([packageId, title]) => {
    const eventName = `lifeos:${packageId}-updated`;
    let lastRecorded = 0;
    const listener: EventListener = () => {
      const now = Date.now();
      if (now - lastRecorded < 800) return;
      lastRecorded = now;
      void addActivity({ type: "package.updated", source: packageId, title: `Обновлены данные: ${title}`, description: "В одном из расширений LifeOS изменились данные." })
        .then(() => window.dispatchEvent(new Event("lifeos:activity-updated")))
        .catch((error) => console.error("Не удалось записать событие активности LifeOS.", error));
    };
    window.addEventListener(eventName, listener);
    listeners.push([eventName, listener]);
  });
  return () => listeners.forEach(([eventName, listener]) => window.removeEventListener(eventName, listener));
}


/** Runs only explicit, user-created rules; no arbitrary scripts or dynamic code are executed. */
export function startAutomationEngine(): () => void {
  // Local-first execution: rules run while the app is open. The persisted
  // rule model is intentionally transport-neutral so a server runner can
  // process the same rules after sync in a future release.
  const packageIds = ["tasks", "timer", "sport", "economy", "notion", "transport", "blyadki"];
  const listeners: Array<[string, EventListener]> = [];
  const recentEvents = new Map<string, number>();
  packageIds.forEach((packageId) => {
    const eventName = `lifeos:${packageId}-updated`;
    const listener: EventListener = () => {
      const now = Date.now();
      const last = recentEvents.get(eventName) ?? 0;
      if (now - last < 500) return;
      recentEvents.set(eventName, now);
      void getAutomations().then(async (rules) => {
        const matching = rules.filter((rule) => rule.enabled && (rule.trigger === "*" || rule.trigger === eventName));
        for (const rule of matching) {
          try {
            if (rule.action === "activity") {
              await addActivity({
                type: "automation.executed",
                source: "automation",
                title: rule.name,
                description: rule.message || `Сработало правило: ${eventName.replace("lifeos:", "").replace("-updated", "")}.`,
                metadata: { ruleId: rule.id, trigger: eventName, executionMode: "local" },
              });
              window.dispatchEvent(new Event("lifeos:activity-updated"));
            } else if (rule.action === "notification" && typeof Notification !== "undefined" && Notification.permission === "granted") {
              new Notification(rule.name, { body: rule.message || "Событие в LifeOS." });
            }
            window.dispatchEvent(new CustomEvent("lifeos:automation-executed", { detail: { ruleId: rule.id, trigger: eventName } }));
          } catch (error) {
            console.error(`Не удалось выполнить автоматизацию «${rule.name}».`, error);
          }
        }
      }).catch((error) => console.error("Ошибка выполнения автоматизации LifeOS.", error));
    };
    window.addEventListener(eventName, listener);
    listeners.push([eventName, listener]);
  });
  return () => listeners.forEach(([eventName, listener]) => window.removeEventListener(eventName, listener));
}
