import type { WidgetDefinition } from "../../contracts/widget/WidgetContract";
const builtIn: WidgetDefinition[] = [
 { id: "lifeos.today", moduleId: "lifeos", title: "Сегодня", description: "Дата и краткая сводка дня.", icon: "☀", defaultSize: "1x1", availableSizes: ["1x1", "2x1"] },
 { id: "lifeos.welcome", moduleId: "lifeos", title: "Добро пожаловать", description: "Информационный виджет LifeOS.", icon: "✦", defaultSize: "2x1", availableSizes: ["1x1", "2x1", "2x2"] },
];
export class WidgetRegistry { private definitions = new Map<string, WidgetDefinition>(builtIn.map(x => [x.id, x])); register(items: WidgetDefinition[]) { for (const item of items) this.definitions.set(item.id, item); } unregisterPackage(moduleId: string) { for (const [id, item] of this.definitions) if (item.moduleId === moduleId && moduleId !== "lifeos") this.definitions.delete(id); } list() { return [...this.definitions.values()]; } get(id: string) { return this.definitions.get(id); } }
export const widgetRegistry = new WidgetRegistry();
