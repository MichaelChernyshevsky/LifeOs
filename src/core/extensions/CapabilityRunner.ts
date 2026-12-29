import { getDevelopmentExtension } from "./developmentRegistry";
import type { ExtensionManifest } from "./types";
import { getInstalledPackage, readInstalledPackage } from "./installedPackages";
import { clearModuleStorage, getModuleStorageSnapshot, setModuleStorageValue } from "../storage/ModuleStorage";

type CapabilityAction = "export" | "import" | "clear";
type CapabilityModule = Record<string, unknown>;
const developmentCapabilityEntries = import.meta.glob<CapabilityModule>("/packages/*/backup.ts");

function getDevelopmentCapabilityLoader(id: string) {
  const path = `/packages/${id}/backup.ts`;
  return developmentCapabilityEntries[path];
}

async function loadCapabilityModule(id: string, preferredSource?: "development" | "zip"): Promise<{ module: CapabilityModule; manifest: ExtensionManifest; source: "development" | "installed" }> {
  const installed = preferredSource === "development" ? undefined : await getInstalledPackage(id);
  if (installed) {
    const runtime = await readInstalledPackage(id);
    if (!runtime.capabilitiesCode) {
      throw new Error(`Пакет "${installed.manifest.name}" не содержит собранный модуль возможностей. Пересоберите ZIP-пакет и установите его обновлённую версию.`);
    }
    const blobUrl = URL.createObjectURL(new Blob([runtime.capabilitiesCode], { type: "text/javascript" }));
    try {
      const module = await import(/* @vite-ignore */ blobUrl) as CapabilityModule;
      return { module, manifest: installed.manifest, source: "installed" };
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
  }

  const development = getDevelopmentExtension(id);
  const devLoader = getDevelopmentCapabilityLoader(id);
  if (development && devLoader) {
    return { module: await devLoader(), manifest: development.manifest, source: "development" };
  }
  throw new Error(`Пакет "${id}" не установлен.`);
}

/**
 * Executes a package-declared capability against that package's own
 * namespaced localStorage snapshot for installed ZIP packages. Development
 * packages run in the existing development context and use their normal store.
 */
export async function runPackageCapability(
  id: string,
  action: CapabilityAction,
  payload?: unknown,
  preferredSource?: "development" | "zip"
): Promise<unknown> {
  const { module, manifest, source } = await loadCapabilityModule(id, preferredSource);
  const exportName = action === "clear"
    ? manifest.capabilities?.data?.clear
    : action === "export"
      ? manifest.capabilities?.backup?.export
      : manifest.capabilities?.backup?.import;
  if (!exportName || typeof module[exportName] !== "function") {
    throw new Error(`Пакет "${id}" не объявил функцию ${action} в manifest.json.`);
  }

  if (source === "development") {
    return action === "import"
      ? await (module[exportName] as (value: unknown) => Promise<unknown> | unknown)(payload)
      : await (module[exportName] as () => Promise<unknown> | unknown)();
  }

  const originalDescriptor = Object.getOwnPropertyDescriptor(window, "localStorage");
  const values = new Map(Object.entries(await getModuleStorageSnapshot(id)));
  const storage: Storage = {
    get length() { return values.size; },
    key(index: number) { return [...values.keys()][index] ?? null; },
    getItem(key: string) { return values.get(String(key)) ?? null; },
    setItem(key: string, value: string) { values.set(String(key), String(value)); },
    removeItem(key: string) { values.delete(String(key)); },
    clear() { values.clear(); },
  };

  try {
    Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
    const result = action === "import"
      ? await (module[exportName] as (value: unknown) => Promise<unknown> | unknown)(payload)
      : await (module[exportName] as () => Promise<unknown> | unknown)();

    if (action !== "export") {
      await clearModuleStorage(id);
      for (const [key, value] of values) await setModuleStorageValue(id, key, value);
      window.dispatchEvent(new CustomEvent("lifeos:module-storage-changed", { detail: { moduleId: id, snapshot: true } }));
    }
    return result;
  } finally {
    if (originalDescriptor) Object.defineProperty(window, "localStorage", originalDescriptor);
    else Reflect.deleteProperty(window, "localStorage");
  }
}
