import type { DashboardWidgetSize } from "./widgetRegistry";
export type SelectedDashboardWidget = { id: string; size: DashboardWidgetSize; backgroundColor?: string; textColor?: string; compact?: boolean; showPackageLabel?: boolean };
export const DASHBOARD_STORAGE_KEY = "lifeos:dashboard-widgets";
export function readDashboardWidgets(): SelectedDashboardWidget[] {
  try {
    const stored = JSON.parse(localStorage.getItem(DASHBOARD_STORAGE_KEY) || "[]") as unknown[];
    return stored.flatMap((item): SelectedDashboardWidget[] => {
      if (typeof item === "string") return [{ id: item, size: "1x1" }];
      if (!item || typeof item !== "object") return [];
      const value = item as { id?: unknown; size?: unknown; backgroundColor?: unknown; textColor?: unknown; compact?: unknown; showPackageLabel?: unknown };
      if (typeof value.id !== "string") return [];
      if (["1x1", "2x1", "1x2", "2x2"].includes(String(value.size))) return [{ id: value.id, size: value.size as DashboardWidgetSize, ...(typeof value.backgroundColor === "string" ? { backgroundColor: value.backgroundColor } : {}), ...(typeof value.textColor === "string" ? { textColor: value.textColor } : {}), ...(typeof value.compact === "boolean" ? { compact: value.compact } : {}), ...(typeof value.showPackageLabel === "boolean" ? { showPackageLabel: value.showPackageLabel } : {}) }];
      if (["small", "medium", "large"].includes(String(value.size))) return [{ id: value.id, size: value.size === "small" ? "1x1" : value.size === "medium" ? "2x1" : "2x2" }];
      return [];
    });
  } catch { return []; }
}
export function saveDashboardWidgets(items: SelectedDashboardWidget[]) { localStorage.setItem(DASHBOARD_STORAGE_KEY, JSON.stringify(items)); }
