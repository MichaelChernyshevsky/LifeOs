import { developmentWidgetFiles } from "../extensions/developmentRegistry";
import { WidgetManager } from "../widgets/WidgetManager";
export type DashboardWidgetSize = "1x1" | "2x1" | "1x2" | "2x2";
export type DashboardWidgetDefinition = {
  id: string; moduleId: string; title: string; description: string; icon: string;
  widgetType: string; defaultSize: DashboardWidgetSize; availableSizes: DashboardWidgetSize[];
};
/** The shared registry receives package definitions discovered from DEV folders. */
export const dashboardWidgetRegistry: DashboardWidgetDefinition[] = [
  ...(developmentWidgetFiles as DashboardWidgetDefinition[]),
  { id: "lifeos.today", moduleId: "lifeos", title: "Сегодня", description: "Текущая дата и краткая сводка.", icon: "calendar", widgetType: "react", defaultSize: "2x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.tasks-due", moduleId: "lifeos", title: "Задачи на сегодня", description: "Количество задач, которые нужно выполнить сегодня.", icon: "list-checks", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.tasks-completed-week", moduleId: "lifeos", title: "Выполнено за неделю", description: "Количество завершённых задач за последние семь дней.", icon: "check-circle", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.habits-today", moduleId: "lifeos", title: "Привычки сегодня", description: "Сколько привычек выполнено сегодня.", icon: "flame", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.projects-active", moduleId: "lifeos", title: "Активные проекты", description: "Количество незавершённых проектов.", icon: "folder-kanban", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.tasks-overdue", moduleId: "lifeos", title: "Просроченные задачи", description: "Задачи с истёкшим сроком выполнения.", icon: "alert-circle", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
  { id: "lifeos.tasks-total", moduleId: "lifeos", title: "Всего задач", description: "Общее количество задач в системе.", icon: "clipboard-list", widgetType: "react", defaultSize: "1x1", availableSizes: ["1x1","2x1"] },
];
WidgetManager.registerPackageWidgets(dashboardWidgetRegistry);
