export type WidgetSize = "1x1" | "2x1" | "1x2" | "2x2";
export type WidgetDefinition = { id: string; moduleId: string; title: string; description: string; icon: string; defaultSize: WidgetSize; availableSizes: WidgetSize[]; entry?: string; widgetType?: string; };
