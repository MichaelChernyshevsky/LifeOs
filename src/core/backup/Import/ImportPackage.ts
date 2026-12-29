import { runPackageCapability } from "../../extensions/CapabilityRunner";
import { importPackageData } from "../../data/DataManager";
import type { BackupPackage } from "../BackupTypes";
export async function importPackage(item: BackupPackage): Promise<void> {
  const payload = { data: item.data, settings: item.settings ?? null, styles: item.styles ?? null };
  try { await importPackageData(item.id, payload); }
  catch (error) {
    // Backward compatibility for ZIPs created before the declarative data schema.
    if (error instanceof Error && /data\/schema|не найден|версия данных|структура данных/i.test(error.message)) {
      await runPackageCapability(item.id, "import", payload);
    } else throw error;
  }
}
