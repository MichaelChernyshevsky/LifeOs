import { widgetRegistry } from "./WidgetRegistry";
import type { WidgetDefinition } from "../../contracts/widget/WidgetContract";
export const WidgetManager = { registerPackageWidgets(widgets: WidgetDefinition[]) { widgetRegistry.register(widgets); }, removePackageWidgets(moduleId: string) { widgetRegistry.unregisterPackage(moduleId); }, getAvailableWidgets() { return widgetRegistry.list(); }, getWidget(id: string) { return widgetRegistry.get(id); } };
