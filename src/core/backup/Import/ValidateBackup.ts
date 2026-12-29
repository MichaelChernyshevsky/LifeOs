import type { LifeOSBackup } from "../BackupTypes";
export async function validateBackup(value: unknown): Promise<LifeOSBackup> {
  if (!value || typeof value !== "object") throw new Error("Файл не является резервной копией LifeOS.");
  const backup = value as Partial<LifeOSBackup>;
  if (backup.format !== "lifeos-backup" || !Array.isArray(backup.packages) || !backup.app || typeof backup.createdAt !== "string") throw new Error("Структура резервной копии не соответствует формату LifeOS.");
  const ids = new Set<string>();
  for (const item of backup.packages) {
    if (!item || typeof item.id !== "string" || !item.id || typeof item.version !== "string" || !("data" in item)) throw new Error("В резервной копии обнаружена некорректная запись пакета.");
    if (ids.has(item.id)) throw new Error(`Пакет «${item.id}» дважды указан в резервной копии.`);
    ids.add(item.id);
  }
  return backup as LifeOSBackup;
}
