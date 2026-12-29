
import { unzipSync, zipSync, strToU8 } from "fflate";
import type { ExtensionManifest } from "./types";
import { getManifestPackagePrefix, isExtensionManifest, isSupportedExtensionApi } from "./manifest";

const DB_NAME = "lifeos-extension-packages";
const STORE_NAME = "packages";
const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_UNPACKED_BYTES = 60 * 1024 * 1024;

export type InstalledPackage = {
  manifest: ExtensionManifest;
  installedAt: string;
  archive: ArrayBuffer;
  /** True only for legacy packages installed automatically by the app. */
  managedByApp?: boolean;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, {
          keyPath: "manifest.id",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

type ValidatedArchive = {
  bytes: Uint8Array;
  files: Record<string, Uint8Array>;
  manifest: ExtensionManifest;
};

type PackageJson = {
  lifeos?: {
    runtimeEntry?: string;
    entry?: string;
    widgetEntry?: string;
  };
};

function isSafePackagePath(value: unknown): value is string {
  return typeof value === "string" &&
    value.trim().length > 0 &&
    !value.startsWith("/") &&
    !value.includes("\\") &&
    !value.split("/").includes("..") &&
    !value.split("/").includes("") &&
    !value.split("/").includes(".");
}

function decodeJson<T>(bytes: Uint8Array, label: string): T {
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    throw new Error(`${label} содержит некорректный JSON.`);
  }
}

/**
 * Converts a source package ZIP into the canonical sandbox archive.
 *
 * A source package may declare lifeos.runtimeEntry in package.json. That file
 * is its sandbox-ready runtime implementation. It is copied to index.js and
 * the install manifest is normalized to point to it. This lets users ZIP the
 * source folder directly; no separate CLI build step is required for packages
 * that provide a runtimeEntry.
 */
async function validateExtensionArchive(file: Blob): Promise<ValidatedArchive> {
  if (file.size > MAX_ARCHIVE_BYTES) {
    throw new Error("Архив превышает лимит 25 МБ.");
  }

  const inputBytes = new Uint8Array(await file.arrayBuffer());
  let inputFiles: Record<string, Uint8Array>;

  try {
    inputFiles = unzipSync(inputBytes);
  } catch {
    throw new Error("Не удалось прочитать ZIP-архив.");
  }

  let total = 0;
  for (const [name, content] of Object.entries(inputFiles)) {
    if (
      name.startsWith("/") ||
      name.split("/").includes("..") ||
      name.includes("\\")
    ) {
      throw new Error("Архив содержит недопустимый путь.");
    }
    total += content.byteLength;
    if (total > MAX_UNPACKED_BYTES) {
      throw new Error("Распакованный пакет превышает лимит 60 МБ.");
    }
  }

  const manifestPath = Object.keys(inputFiles).find(
    (name) => name === "manifest.json" || name.endsWith("/manifest.json")
  );
  if (!manifestPath) {
    throw new Error("В архиве отсутствует manifest.json.");
  }

  const sourceManifest = decodeJson<unknown>(inputFiles[manifestPath], "manifest.json");
  if (!isExtensionManifest(sourceManifest)) {
    throw new Error("manifest.json не соответствует формату LifeOS.");
  }
  if (!isSupportedExtensionApi(sourceManifest)) {
    throw new Error(`Неподдерживаемая версия Module API: ${sourceManifest.apiVersion}.`);
  }

  const prefix = getManifestPackagePrefix(manifestPath);
  const packageJsonPath = `${prefix}package.json`;
  const packageJsonBytes = inputFiles[packageJsonPath];
  const packageJson = packageJsonBytes
    ? decodeJson<PackageJson>(packageJsonBytes, "package.json")
    : undefined;

  let normalizedManifest: ExtensionManifest = { ...sourceManifest };
  let normalizedFiles: Record<string, Uint8Array> = { ...inputFiles };

  if (!/\.(m?js)$/i.test(sourceManifest.entry)) {
    const runtimeEntry = packageJson?.lifeos?.runtimeEntry;

    if (!runtimeEntry || !isSafePackagePath(runtimeEntry)) {
      throw new Error(
        `Пакет «${sourceManifest.id}» содержит исходную точку входа «${sourceManifest.entry}», ` +
        "но package.json не объявляет корректный lifeos.runtimeEntry. " +
        "Для ZIP-установки пакет должен содержать готовую sandbox-точку входа и указать её в package.json."
      );
    }

    const runtimePath = `${prefix}${runtimeEntry}`;
    const runtimeCode = inputFiles[runtimePath];
    if (runtimeCode) {
      const runtimeText = new TextDecoder().decode(runtimeCode);
      if (/\bfrom\s*["'](?:react|react-dom|@lifeos\/sdk)["']|\bimport\s*["'](?:react|react-dom|@lifeos\/sdk)["']/.test(runtimeText)) {
        throw new Error(`Пакет «${sourceManifest.name}» содержит необработанный импорт React. Для ZIP установки сначала соберите пакет командой «npm run build:extensions -- ${sourceManifest.id}» и установите ZIP из dist/extensions.`);
      }
    }
    if (!runtimeCode) {
      throw new Error(
        `Не найден runtimeEntry «${runtimeEntry}», указанный в package.json.`
      );
    }

    // The production runtime is stored at the archive root, regardless of
    // whether the uploaded ZIP contains an enclosing package folder.
    const productionFiles: Record<string, Uint8Array> = {
      "manifest.json": new Uint8Array(),
      "index.js": new Uint8Array(runtimeCode),
    };

    // Preserve the original source tree for diagnostics and future migrations.
    for (const [name, content] of Object.entries(inputFiles)) {
      if (name.startsWith(prefix) && !name.endsWith("/")) {
        const relative = name.slice(prefix.length);
        if (relative && !relative.startsWith("../")) {
          productionFiles[`source/${relative}`] = new Uint8Array(content);
        }
      }
    }

    const cssFiles = Object.entries(inputFiles)
      .filter(([name]) => name.startsWith(prefix) && name.toLowerCase().endsWith(".css"))
      .sort(([a], [b]) => a.localeCompare(b));

    const cssText = cssFiles
      .map(([, content]) => new TextDecoder().decode(content))
      .filter(Boolean)
      .join("\n\n");
    productionFiles["style.css"] = strToU8(cssText);

    if (Array.isArray(sourceManifest.widgets)) {
      const widgetsPath = `${prefix}widgets.json`;
      const widgetsBytes = inputFiles[widgetsPath] ??
        strToU8(JSON.stringify({ moduleId: sourceManifest.id, widgets: sourceManifest.widgets }, null, 2));
      productionFiles["widgets.json"] = new Uint8Array(widgetsBytes);
      normalizedManifest = {
        ...sourceManifest,
        entry: "index.js",
        widgetEntry: undefined,
        widgets: "widgets.json",
      };
    } else if (typeof sourceManifest.widgets === "string") {
      if (!isSafePackagePath(sourceManifest.widgets)) {
        throw new Error("В manifest.json указан недопустимый путь к widgets.");
      }
      const widgetBytes = inputFiles[`${prefix}${sourceManifest.widgets}`];
      if (!widgetBytes) {
        throw new Error(`В архиве отсутствует файл виджетов: ${sourceManifest.widgets}.`);
      }
      productionFiles["widgets.json"] = new Uint8Array(widgetBytes);
      normalizedManifest = {
        ...sourceManifest,
        entry: "index.js",
        widgetEntry: undefined,
        widgets: "widgets.json",
      };
    } else {
      normalizedManifest = {
        ...sourceManifest,
        entry: "index.js",
        widgetEntry: undefined,
      };
    }

    const capabilitiesBytes = inputFiles[`${prefix}capabilities.js`];
    if (capabilitiesBytes) {
      productionFiles["capabilities.js"] = new Uint8Array(capabilitiesBytes);
    }

    productionFiles["manifest.json"] = strToU8(
      JSON.stringify(normalizedManifest, null, 2)
    );
    normalizedFiles = unzipSync(zipSync(productionFiles, { level: 6 }));
  } else {
    const entryPath = `${prefix}${sourceManifest.entry}`;
    if (!inputFiles[entryPath]) {
      throw new Error(`В архиве отсутствует entry-файл: ${sourceManifest.entry}.`);
    }
    if (typeof sourceManifest.widgets === "string" &&
      !inputFiles[`${prefix}${sourceManifest.widgets}`]) {
      throw new Error(`В архиве отсутствует файл виджетов: ${sourceManifest.widgets}.`);
    }
  }

    // Ensure that every installed package has a collected runtime stylesheet,
  // including packages whose manifest already points to a JavaScript entry.
  const runtimeManifestPath = Object.keys(normalizedFiles).find(
    (name) => name === "manifest.json" || name.endsWith("/manifest.json")
  );

  if (!runtimeManifestPath) {
    throw new Error("Не удалось определить путь к runtime-манифесту.");
  }

  const runtimePrefix = getManifestPackagePrefix(runtimeManifestPath);
  const runtimeStylePath = `${runtimePrefix}style.css`;

  if (!normalizedFiles[runtimeStylePath]) {
    const cssFiles = Object.entries(inputFiles)
      .filter(([name]) =>
        name.startsWith(prefix) &&
        name.toLowerCase().endsWith(".css")
      )
      .sort(([a], [b]) => a.localeCompare(b));

    const cssText = cssFiles
      .map(([, content]) => new TextDecoder().decode(content))
      .filter(Boolean)
      .join("\n\n");

    normalizedFiles[runtimeStylePath] = strToU8(cssText);
  }

  const normalizedManifestPath = Object.keys(normalizedFiles).find(
    (name) => name === "manifest.json" || name.endsWith("/manifest.json")
  );
  if (!normalizedManifestPath) {
    throw new Error("Не удалось подготовить manifest.json для установки.");
  }
  const finalManifest = decodeJson<unknown>(
    normalizedFiles[normalizedManifestPath],
    "Подготовленный manifest.json"
  );
  if (!isExtensionManifest(finalManifest) || !isSupportedExtensionApi(finalManifest)) {
    throw new Error("Не удалось подготовить совместимый runtime-манифест LifeOS.");
  }

  const finalPrefix = getManifestPackagePrefix(normalizedManifestPath);
  const finalEntry = normalizedFiles[`${finalPrefix}${finalManifest.entry}`];
  if (!finalEntry) {
    throw new Error(`В подготовленном архиве отсутствует runtime-файл: ${finalManifest.entry}.`);
  }
  if (typeof finalManifest.widgets === "string" &&
    !normalizedFiles[`${finalPrefix}${finalManifest.widgets}`]) {
    throw new Error(`В подготовленном архиве отсутствует файл виджетов: ${finalManifest.widgets}.`);
  }

  const outputBytes = normalizedFiles === inputFiles
    ? inputBytes
    : zipSync(normalizedFiles, { level: 6 });

  return { bytes: outputBytes, files: normalizedFiles, manifest: finalManifest };
}

export async function readExtensionZipManifest(
  file: Blob
): Promise<ExtensionManifest> {
  return (await validateExtensionArchive(file)).manifest;
}

export async function installExtensionZip(
  file: Blob,
  options: { managedByApp?: boolean } = {}
): Promise<{ manifest: ExtensionManifest; updated: boolean }> {
  const { bytes, manifest } = await validateExtensionArchive(file);

  const normalizedArchive = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(normalizedArchive).set(bytes);

  const db = await openDatabase();

  let updated = false;

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);

    const existingRequest = store.get(manifest.id);

    existingRequest.onsuccess = () => {
      const existing = existingRequest.result as
        | InstalledPackage
        | undefined;

      updated = Boolean(existing);

      store.put({
        manifest,
        installedAt: existing?.installedAt ?? new Date().toISOString(),
        archive: normalizedArchive,
        managedByApp: options.managedByApp === true,
      } satisfies InstalledPackage);
    };

    existingRequest.onerror = () => reject(existingRequest.error);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () =>
      reject(tx.error ?? new Error("Не удалось сохранить ZIP-пакет."));
  });

  db.close();

  return { manifest, updated };
}

export async function getInstalledPackage(
  id: string
): Promise<InstalledPackage | null> {
  const db = await openDatabase();

  const item = await new Promise<InstalledPackage | null>(
    (resolve, reject) => {
      const request = db
        .transaction(STORE_NAME)
        .objectStore(STORE_NAME)
        .get(id);

      request.onsuccess = () => {
        resolve(
          (request.result as InstalledPackage | undefined) ?? null
        );
      };

      request.onerror = () => reject(request.error);
    }
  );

  db.close();

  return item;
}

export async function readInstalledPackage(
  id: string
): Promise<{
  manifest: ExtensionManifest;
  entryCode: string;
  css: string;
  widgets: Array<Record<string, unknown>>;
  capabilitiesCode: string;
  dataSchema?: unknown;
}> {
  const installed = await getInstalledPackage(id);

  if (!installed) {
    throw new Error("Установленный пакет не найден.");
  }

  const files = unzipSync(new Uint8Array(installed.archive));

  const manifestPath = Object.keys(files).find(
    (name) => name === "manifest.json" || name.endsWith("/manifest.json")
  );

  if (!manifestPath) {
    throw new Error("В сохранённом пакете отсутствует manifest.json.");
  }

  const prefix = getManifestPackagePrefix(manifestPath);

  const entry = files[`${prefix}${installed.manifest.entry}`];

  if (!entry) {
    throw new Error(
      `Не найден entry-файл ${installed.manifest.entry}.`
    );
  }

  const widgetsFile = installed.manifest.widgets
    ? files[`${prefix}${installed.manifest.widgets}`]
    : undefined;

  let widgets: Array<Record<string, unknown>> = [];

  if (widgetsFile) {
    const parsed = JSON.parse(
      new TextDecoder().decode(widgetsFile)
    ) as { widgets?: unknown };

    if (Array.isArray(parsed.widgets)) {
      widgets = parsed.widgets.filter(
        (item): item is Record<string, unknown> =>
          !!item && typeof item === "object"
      );
    }
  }

  const schemaBytes = files[`${prefix}source/data/schema.json`] ?? files[`${prefix}data/schema.json`];
  let dataSchema: unknown;
  if (schemaBytes) {
    try { dataSchema = JSON.parse(new TextDecoder().decode(schemaBytes)); } catch { throw new Error(`Пакет «${id}» содержит некорректную схему данных.`); }
  }

  return {
    manifest: installed.manifest,
    dataSchema,
    entryCode: new TextDecoder().decode(entry),
    css: files[`${prefix}style.css`]
      ? new TextDecoder().decode(files[`${prefix}style.css`])
      : "",
    widgets,
    capabilitiesCode: files[`${prefix}capabilities.js`]
      ? new TextDecoder().decode(files[`${prefix}capabilities.js`])
      : "",
  };
}

export async function listInstalledPackages(): Promise<InstalledPackage[]> {
  const db = await openDatabase();

  const items = await new Promise<InstalledPackage[]>(
    (resolve, reject) => {
      const request = db
        .transaction(STORE_NAME)
        .objectStore(STORE_NAME)
        .getAll();

      request.onsuccess = () => {
        resolve(request.result as InstalledPackage[]);
      };

      request.onerror = () => reject(request.error);
    }
  );

  db.close();

  return items;
}

export async function clearInstalledPackageData(id: string): Promise<void> {
  const { resetPackage } = await import("../backup/Reset/ResetPackage");
  await resetPackage(id);
}

export async function uninstallExtension(id: string): Promise<void> {
  const db = await openDatabase();

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");

    tx.objectStore(STORE_NAME).delete(id);

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () =>
      reject(tx.error ?? new Error("Не удалось удалить ZIP-пакет."));
  });

  db.close();
}
