import { getEconomyData, importEconomyData, resetEconomyData } from "./services/economyStorage";
import type { EconomyData } from "./data";

export interface EconomyPackageBackup {
  data: EconomyData;
  settings: null;
  styles: null;
}

/** LifeOS package capability: backup. */
export async function exportData(): Promise<EconomyPackageBackup> {
  return {
    data: getEconomyData(),
    settings: null,
    styles: null
  };
}

export async function importData(backup: unknown): Promise<void> {
  if (!backup || typeof backup !== "object") {
    throw new Error("Некорректные данные резервной копии Economy");
  }

  const value = backup as Record<string, unknown>;
  // Accept both the current common envelope and the previous raw EconomyData shape.
  const candidate = value.data && typeof value.data === "object"
    ? value.data as Partial<EconomyData>
    : value as Partial<EconomyData>;

  if (
    !Array.isArray(candidate.transactions) ||
    !Array.isArray(candidate.categories)
  ) {
    throw new Error("Некорректные данные Economy");
  }

  importEconomyData(candidate as EconomyData);
}

/** Clears user data while keeping the package installed. */
export async function clearData(): Promise<void> {
  resetEconomyData();
}
