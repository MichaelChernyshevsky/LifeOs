import { AppSettingsStore } from "../../settings/AppSettings";
import { listInstalledPackages } from "../../extensions/installedPackages";
import { developmentExtensions } from "../../extensions/developmentRegistry";
import { exportPackage } from "./ExportPackage";
import type { LifeOSBackup } from "../BackupTypes";

export async function exportApplication(selectedIds: string[], includeAppSettings = true): Promise<LifeOSBackup> {
  const installed = await listInstalledPackages();
  const manifests = new Map(developmentExtensions.map(x => [x.manifest.id, x.manifest]));
  for (const item of installed) manifests.set(item.manifest.id, item.manifest);
  const packages = [];
  for (const manifest of manifests.values()) if (selectedIds.includes(manifest.id)) packages.push(await exportPackage(manifest));
  return {
    format: "lifeos-backup", createdAt: new Date().toISOString(),
    app: { name: "LifeOS", version: "0.1.0", platform: navigator.platform || "unknown" },
    packages,
    ...(includeAppSettings ? { appSettings: AppSettingsStore.export() } : {}),
  };
}
