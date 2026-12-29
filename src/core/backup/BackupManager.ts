import { exportApplication } from "./Export/ExportApplication";
import { importApplication } from "./Import/ImportApplication";
import { validateBackup } from "./Import/ValidateBackup";
export { validateBackup };
export type { LifeOSBackup, BackupPackage } from "./BackupTypes";
export const createBackup = exportApplication;
export async function restoreBackup(value: unknown) { return importApplication(await validateBackup(value)); }
