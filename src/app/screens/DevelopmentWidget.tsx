import { useEffect, useState, type ComponentType } from "react";
import { getDevelopmentWidget } from "../../core/extensions/developmentRegistry";

export function DevelopmentWidget({ moduleId, widgetId }: { moduleId: string; widgetId: string }) {
  const [Widget, setWidget] = useState<ComponentType<{ widgetId?: string }> | null>(null);
  useEffect(() => {
    let active = true;
    const load = getDevelopmentWidget(moduleId);
    if (!load) { setWidget(null); return; }
    load().then((result) => { if (active) setWidget(() => result.default as ComponentType<{ widgetId?: string }>); });
    return () => { active = false; };
  }, [moduleId]);
  return Widget ? <Widget widgetId={widgetId} /> : <div className="dashboard-widget-placeholder"><span>◇</span><b>Загрузка виджета…</b></div>;
}
