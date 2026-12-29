import { AppSettingsStore } from "../../settings/AppSettings";
import { listInstalledPackages } from "../../extensions/installedPackages";
import { developmentExtensions } from "../../extensions/developmentRegistry";
import { importPackage } from "./ImportPackage";
import type { LifeOSBackup } from "../BackupTypes";
export async function importApplication(backup: LifeOSBackup): Promise<{ restored: string[]; missing: string[] }> {
  const installed = await listInstalledPackages();
  const available = new Set([...developmentExtensions.map(x => x.manifest.id), ...installed.map(x => x.manifest.id)]);
  const restored: string[] = [], missing: string[] = [];
  // Validate all targets before mutating anything.
  for (const item of backup.packages) if (!available.has(item.id)) missing.push(item.id);
  if (backup.appSettings) AppSettingsStore.import(backup.appSettings);
  for (const item of backup.packages) if (available.has(item.id)) { await importPackage(item); restored.push(item.id); }
  return { restored, missing };
}
