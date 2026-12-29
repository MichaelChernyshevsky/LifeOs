
import { getWellbeingData, importWellbeingData, resetWellbeingData } from "./services/wellbeingStorage";
import type { WellbeingData } from "./data";
export interface WellbeingPackageBackup { data: WellbeingData; settings: null; styles: null; }
export async function exportData(): Promise<WellbeingPackageBackup> {
  return { data: getWellbeingData(), settings: null, styles: null };
}
export async function importData(backup: unknown): Promise<void> {
  if (!backup || typeof backup !== "object") throw new Error("Некорректная резервная копия Wellbeing");
  const value=backup as Record<string,unknown>;
  const candidate=(value.data && typeof value.data==="object" ? value.data : value) as Partial<WellbeingData>;
  if (!Array.isArray(candidate.water)||!Array.isArray(candidate.sleep)||!Array.isArray(candidate.weight)||!Array.isArray(candidate.events))
    throw new Error("Файл не содержит корректные данные Wellbeing");
  importWellbeingData(candidate);
}
export async function clearData(): Promise<void> { resetWellbeingData(); }
