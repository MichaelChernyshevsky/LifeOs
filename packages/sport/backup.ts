import {
  clearData as clearSportData,
  getData,
  importData as importSportData,
  type SportData
} from "./data";

export interface SportPackageBackup {
  data: SportData;
  settings: null;
  styles: null;
}

/** LifeOS package capability: backup. */
export async function exportData(): Promise<SportPackageBackup> {
  return {
    data: getData(),
    settings: null,
    styles: null
  };
}

export async function importData(backup: unknown): Promise<void> {
  if (!backup || typeof backup !== "object") {
    throw new Error("Некорректные данные резервной копии Sport");
  }

  const value = backup as Record<string, unknown>;

  // Current package backup envelope.
  const currentData = value.data;
  if (currentData && typeof currentData === "object") {
    const data = currentData as Partial<SportData>;
    if (
      Array.isArray(data.workouts) &&
      Array.isArray(data.activityTypes) &&
      Array.isArray(data.workoutTypes)
    ) {
      await importSportData({ version: 1, ...data } as SportData & { version: 1 });
      return;
    }
  }

  // Backward compatibility with the previous { version: 1, ...data } format.
  const legacy = value as Partial<SportData> & { version?: number };
  if (
    legacy.version === 1 &&
    Array.isArray(legacy.workouts) &&
    Array.isArray(legacy.activityTypes) &&
    Array.isArray(legacy.workoutTypes)
  ) {
    await importSportData(legacy as SportData & { version: 1 });
    return;
  }

  throw new Error("Некорректные данные резервной копии Sport");
}

/** Clears user data while keeping the package installed. */
export async function clearData(): Promise<void> {
  await clearSportData();
}
