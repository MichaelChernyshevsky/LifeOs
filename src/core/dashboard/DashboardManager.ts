import type { DashboardWidgetSize } from "./widgetRegistry";
import type { SelectedDashboardWidget } from "./DashboardStore";
export function addDashboardWidget(current: SelectedDashboardWidget[], id: string, size: DashboardWidgetSize) { return current.some(item => item.id === id) ? current : [...current, { id, size }]; }
export function removeDashboardWidget(current: SelectedDashboardWidget[], id: string) { return current.filter(item => item.id !== id); }
export function reorderDashboardWidget(current: SelectedDashboardWidget[], draggedId: string, targetId: string) {
  if (draggedId === targetId) return current;
  const next = [...current], from = next.findIndex(item => item.id === draggedId), to = next.findIndex(item => item.id === targetId);
  if (from < 0 || to < 0) return current;
  const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;
}
