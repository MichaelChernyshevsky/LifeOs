import { runPackageCapability } from "../../extensions/CapabilityRunner";
import { exportPackageData } from "../../data/DataManager";
import type { ExtensionManifest } from "../../extensions/types";
import type { BackupPackage, PackageBackupEnvelope } from "../BackupTypes";

export async function exportPackage(manifest: ExtensionManifest): Promise<BackupPackage> {
  let result: unknown;
  try { result = await exportPackageData(manifest.id); }
  catch { result = await runPackageCapability(manifest.id, "export"); }
  // Legacy packages may return a raw model. Core normalizes it to one envelope.
  const envelope = result && typeof result === "object" && "data" in result
    ? result as PackageBackupEnvelope
    : { data: result, settings: null, styles: null };
  if (envelope.data === undefined) throw new Error(`Пакет «${manifest.name}» не вернул данные для резервной копии.`);
  return {
    id: manifest.id, name: manifest.name, version: manifest.version,
    apiVersion: manifest.apiVersion, manifest, exportedAt: new Date().toISOString(),
    data: envelope.data, settings: envelope.settings ?? null, styles: envelope.styles ?? null,
  };
}
