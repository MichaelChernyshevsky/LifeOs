import { useEffect, useMemo, useState } from "react";
import { listInstalledPackages, readInstalledPackage } from "../../core/extensions/installedPackages";
import { SandboxedExtensionFrame } from "../../core/extensions/runtime/SandboxedExtensionFrame";
import { DevelopmentWidget } from "./DevelopmentWidget";
import { dashboardWidgetRegistry, type DashboardWidgetSize } from "../../core/dashboard/widgetRegistry";
import { readDashboardWidgets, saveDashboardWidgets, type SelectedDashboardWidget } from "../../core/dashboard/DashboardStore";
import { addDashboardWidget, removeDashboardWidget, reorderDashboardWidget } from "../../core/dashboard/DashboardManager";
import BuiltinDashboardWidget from "../../core/widgets/builtin/BuiltinDashboardWidget";
import { WidgetManager } from "../../core/widgets/WidgetManager";
import { getPageStyle, getWidgetStyle } from "../../core/styles/Layout";
import { ExtensionIcon } from "../ExtensionIcon";
import { ListTodo } from "lucide-react";

type SelectedWidget = SelectedDashboardWidget;
type WidgetDefinition = (typeof dashboardWidgetRegistry)[number] & { source?: "development" | "installed" | "app" };
type Props = { installedModuleIds: string[]; onOpenExtensions: () => void };

const sizeLabels: Record<DashboardWidgetSize, string> = {
  "1x1": "1 × 1 · Маленький",
  "2x1": "2 × 1 · Широкий",
  "1x2": "1 × 2 · Высокий",
  "2x2": "2 × 2 · Большой",
};

export function DashboardScreen({ installedModuleIds, onOpenExtensions }: Props) {
  const [selectedWidgets, setSelectedWidgets] = useState<SelectedWidget[]>(readDashboardWidgets);
  const [showPicker, setShowPicker] = useState(false);
  const [chosenSizes, setChosenSizes] = useState<Record<string, DashboardWidgetSize>>({});
  const [chosenColors, setChosenColors] = useState<Record<string, { backgroundColor?: string; textColor?: string }>>({});
  const [chosenOptions, setChosenOptions] = useState<Record<string, { compact?: boolean; showPackageLabel?: boolean }>>({});
  const [activeWidgetId, setActiveWidgetId] = useState<string | null>(null);
  const [installedWidgetDefinitions, setInstalledWidgetDefinitions] = useState<WidgetDefinition[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [visitStreak, setVisitStreak] = useState({ current: 0, longest: 0, total: 0 });

  useEffect(() => {
    const key = "lifeos:visit-days:v1";
    const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    let days: string[] = [];
    try { const saved = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(saved)) days = saved.filter((value): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)); } catch { days = []; }
    days = [...new Set([...days, dateKey(new Date())])].sort();
    localStorage.setItem(key, JSON.stringify(days));
    const set = new Set(days);
    const streakAt = (end: Date) => { let count = 0; const cursor = new Date(end); cursor.setHours(12,0,0,0); while (set.has(dateKey(cursor))) { count++; cursor.setDate(cursor.getDate()-1); } return count; };
    const today = new Date(); const yesterday = new Date(today); yesterday.setDate(yesterday.getDate()-1);
    const current = set.has(dateKey(today)) ? streakAt(today) : streakAt(yesterday);
    let longest = 0, run = 0, previous: Date | null = null;
    for (const value of days) { const d = new Date(`${value}T12:00:00`); if (previous) { const expected = new Date(previous); expected.setDate(expected.getDate()+1); if (dateKey(expected) === value) run++; else run=1; } else run=1; longest=Math.max(longest,run); previous=d; }
    setVisitStreak({ current, longest, total: days.length });
  }, []);

  useEffect(() => {
    let cancelled = false;
    listInstalledPackages().then(async (packages) => {
      const definitions: WidgetDefinition[] = [];
      for (const item of packages) {
        if (!installedModuleIds.includes(item.manifest.id)) continue;
        try {
          const loaded = await readInstalledPackage(item.manifest.id);
          for (const widget of loaded.widgets) {
            const widgetTitle = typeof widget.title === "string" ? widget.title : widget.name;
            if (typeof widget.id !== "string" || typeof widgetTitle !== "string") continue;
            definitions.push({
              id: widget.id, moduleId: item.manifest.id, title: widgetTitle,
              description: typeof widget.description === "string" ? widget.description : "Виджет расширения.",
              icon: typeof widget.icon === "string" ? widget.icon : "◇",
              widgetType: typeof widget.widgetType === "string" ? widget.widgetType : "runtime",
              defaultSize: (["1x1", "2x1", "1x2", "2x2"].includes(String(widget.defaultSize)) ? widget.defaultSize : "1x1") as DashboardWidgetSize,
              availableSizes: (Array.isArray(widget.availableSizes) ? widget.availableSizes : ["1x1"]).filter((size): size is DashboardWidgetSize => ["1x1", "2x1", "1x2", "2x2"].includes(String(size))),
              source: "installed",
            });
          }
        } catch { /* malformed optional widget metadata does not prevent dashboard use */ }
      }
      if (!cancelled) setInstalledWidgetDefinitions(definitions);
    }).catch(() => { if (!cancelled) setInstalledWidgetDefinitions([]); });
    return () => { cancelled = true; };
  }, [installedModuleIds.join("|")]);

  const availableWidgets = useMemo(() => {
    WidgetManager.registerPackageWidgets([...dashboardWidgetRegistry, ...installedWidgetDefinitions]);
    return WidgetManager.getAvailableWidgets()
      .filter(widget => widget.moduleId === "lifeos" || installedModuleIds.includes(widget.moduleId))
      .map(widget => ({ ...widget, widgetType: widget.widgetType || "runtime", source: widget.moduleId === "lifeos" ? "app" as const : installedWidgetDefinitions.some(item => item.id === widget.id) ? "installed" as const : "development" as const })) as WidgetDefinition[];
  }, [installedModuleIds, installedWidgetDefinitions]);
  const availableWidgetIds = useMemo(() => new Set(availableWidgets.map((widget) => widget.id)), [availableWidgets]);
  useEffect(() => { if (!activeWidgetId || !availableWidgetIds.has(activeWidgetId)) setActiveWidgetId(availableWidgets[0]?.id ?? null); }, [activeWidgetId, availableWidgetIds, availableWidgets]);
  const activeWidget = availableWidgets.find(widget => widget.id === activeWidgetId) ?? null;

  useEffect(() => {
    const validSelection = selectedWidgets.filter((item) => availableWidgetIds.has(item.id));
    if (validSelection.length !== selectedWidgets.length) setSelectedWidgets(validSelection);
  }, [availableWidgetIds, selectedWidgets]);

  useEffect(() => {
    saveDashboardWidgets(selectedWidgets);
  }, [selectedWidgets]);

  function addWidget(id: string) {
    const definition = availableWidgets.find((widget) => widget.id === id);
    if (!definition || selectedWidgets.some((item) => item.id === id)) return;
    setSelectedWidgets((current) => addDashboardWidget(current, id, chosenSizes[id] ?? definition.defaultSize).map(item => item.id === id ? { ...item, showPackageLabel: true, compact: false, ...chosenColors[id], ...chosenOptions[id] } : item));
  }

  function removeWidget(id: string) { setSelectedWidgets((current) => removeDashboardWidget(current, id)); }
  function changeWidgetSize(id: string, size: DashboardWidgetSize) { setSelectedWidgets(current => current.map(item => item.id === id ? { ...item, size } : item)); }
  function changeWidgetColor(id: string, field: "backgroundColor" | "textColor", value: string) {
    setChosenColors(current => ({ ...current, [id]: { ...current[id], [field]: value } }));
    setSelectedWidgets(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));
  }
  function changeWidgetOption(id: string, field: "compact" | "showPackageLabel", value: boolean) {
    setChosenOptions(current => ({ ...current, [id]: { ...current[id], [field]: value } }));
    setSelectedWidgets(current => current.map(item => item.id === id ? { ...item, [field]: value } : item));
  }
  function moveWidget(targetId: string) { if (!draggedId) return; setSelectedWidgets(current => reorderDashboardWidget(current, draggedId, targetId)); setDraggedId(null); }

  return <div className="dashboard home-dashboard" style={getPageStyle()}>
    <div className="page-heading">
      <div>
        <div className="overline">ВАШЕ ПРОСТРАНСТВО</div>
        <h1>Главная</h1>
        <p>Соберите главную страницу из виджетов установленных пакетов.</p>
      </div>
      <button className="primary-button" onClick={() => { setShowPicker(value => !value); if (!activeWidgetId) setActiveWidgetId(availableWidgets[0]?.id ?? null); }}>
        {showPicker ? "Закрыть настройку" : "＋ Настроить виджеты"}
      </button>
    </div>

    {showPicker && <section className="widget-picker panel">
      <div className="panel-heading"><div><h2>Настройка виджетов</h2><p className="widget-picker-note">Выберите виджет, настройте его размер и добавьте на главную.</p></div><button className="text-link" onClick={() => setShowPicker(false)}>Готово</button></div>
      {activeWidget ? <div className="widget-picker-layout">
        <div className="widget-picker-visual-column">
          <div className="widget-picker-preview-stage">
            <article className={`panel dashboard-widget widget-size-${chosenSizes[activeWidget.id] ?? activeWidget.defaultSize} ${(chosenOptions[activeWidget.id]?.compact ?? selectedWidgets.find(item => item.id === activeWidget.id)?.compact) ? "widget-compact" : ""}`} style={{ ...getWidgetStyle(chosenSizes[activeWidget.id] ?? activeWidget.defaultSize), "--panel": chosenColors[activeWidget.id]?.backgroundColor || selectedWidgets.find(item => item.id === activeWidget.id)?.backgroundColor || undefined, "--text": chosenColors[activeWidget.id]?.textColor || selectedWidgets.find(item => item.id === activeWidget.id)?.textColor || undefined } as React.CSSProperties}>
              {(chosenOptions[activeWidget.id]?.showPackageLabel ?? selectedWidgets.find(item => item.id === activeWidget.id)?.showPackageLabel ?? true) && <div className="widget-card-top"><span className="overline">{activeWidget.moduleId.toUpperCase()}</span></div>}
              {activeWidget.source === "app" ? <BuiltinDashboardWidget widgetId={activeWidget.id}/> : activeWidget.source === "installed" ? <SandboxedExtensionFrame moduleId={activeWidget.moduleId} widgetId={activeWidget.id} className="extension-runtime-frame widget-runtime-frame" /> : <DevelopmentWidget moduleId={activeWidget.moduleId} widgetId={activeWidget.id} />}
            </article>
          </div>
          <div className="widget-picker-catalog"><div className="widget-picker-catalog-heading">ДОСТУПНЫЕ ВИДЖЕТЫ</div>{availableWidgets.map(widget => <button key={widget.id} className={`widget-picker-catalog-item ${activeWidget.id === widget.id ? "active" : ""}`} onClick={() => setActiveWidgetId(widget.id)}><span>{widget.moduleId === "lifeos" ? <ListTodo size={18}/> : <ExtensionIcon id={widget.moduleId} size={18}/>}</span><span><b>{widget.title}</b><small>{widget.moduleId === "lifeos" ? "LifeOS" : widget.moduleId}</small></span><i>{selectedWidgets.some(item => item.id === widget.id) ? "Добавлен" : ""}</i></button>)}</div>
        </div>
        <aside className="widget-picker-settings"><div><div className="widget-picker-package-label">{activeWidget.moduleId === "lifeos" ? "ВСТРОЕННЫЙ ВИДЖЕТ" : `ПАКЕТ ${activeWidget.moduleId.toUpperCase()}`}</div><h3>{activeWidget.title}</h3><p>{activeWidget.description}</p></div>
          <div className="widget-picker-setting-block"><b>Размер виджета</b><div className="widget-size-picker" aria-label={`Размер виджета ${activeWidget.title}`}>{activeWidget.availableSizes.map(size => <button key={size} type="button" className={(chosenSizes[activeWidget.id] ?? activeWidget.defaultSize) === size ? "selected" : ""} onClick={() => { setChosenSizes(current => ({ ...current, [activeWidget.id]: size })); if (selectedWidgets.some(item => item.id === activeWidget.id)) changeWidgetSize(activeWidget.id, size); }}><span>{size.replace("x", " × ")}</span><small>{sizeLabels[size].split(" · ")[1]}</small></button>)}</div></div>
          <div className="widget-picker-setting-block"><b>Цвет фона</b><div className="widget-color-control"><input aria-label="Цвет фона виджета" type="color" value={chosenColors[activeWidget.id]?.backgroundColor || selectedWidgets.find(item => item.id === activeWidget.id)?.backgroundColor || "#252525"} onChange={event => changeWidgetColor(activeWidget.id, "backgroundColor", event.target.value)} /><span>Фон карточки</span></div></div>
          <div className="widget-picker-setting-block"><b>Цвет текста</b><div className="widget-color-control"><input aria-label="Цвет текста виджета" type="color" value={chosenColors[activeWidget.id]?.textColor || selectedWidgets.find(item => item.id === activeWidget.id)?.textColor || "#f2f2f2"} onChange={event => changeWidgetColor(activeWidget.id, "textColor", event.target.value)} /><span>Текст виджета</span></div></div>
          <div className="widget-picker-setting-block widget-display-options"><b>Отображение</b><label><input type="checkbox" checked={chosenOptions[activeWidget.id]?.compact ?? selectedWidgets.find(item => item.id === activeWidget.id)?.compact ?? false} onChange={event => changeWidgetOption(activeWidget.id, "compact", event.target.checked)}/> Компактный вид</label><label><input type="checkbox" checked={chosenOptions[activeWidget.id]?.showPackageLabel ?? selectedWidgets.find(item => item.id === activeWidget.id)?.showPackageLabel ?? true} onChange={event => changeWidgetOption(activeWidget.id, "showPackageLabel", event.target.checked)}/> Показывать название пакета</label></div>
          <button className="install-button widget-picker-add" disabled={selectedWidgets.some(item => item.id === activeWidget.id)} onClick={() => addWidget(activeWidget.id)}>{selectedWidgets.some(item => item.id === activeWidget.id) ? "Уже на главной" : "＋ Добавить виджет"}</button>
        </aside>
      </div> : <p className="widget-picker-note">Установите пакет с виджетами, чтобы добавить их на главную.</p>}
    </section>}

    <section className="dashboard-visit-streak"><div><span>✦</span><div><b>{visitStreak.current} {visitStreak.current === 1 ? "день" : "дней"} подряд</b><small>Заходы в LifeOS</small></div></div><div><small>Лучшая серия</small><strong>{visitStreak.longest} дн.</strong></div><div><small>Всего дней</small><strong>{visitStreak.total}</strong></div></section>

    {selectedWidgets.length === 0 ? <section className="dashboard-empty">
      <div className="dashboard-empty-icon">▦</div>
      <h2>Главная пока пуста</h2>
      <p>Добавьте виджеты из установленных пакетов. Для каждого можно выбрать ширину и высоту: 1×1, 2×1, 1×2 или 2×2.</p>
      <button className="text-link" onClick={() => setShowPicker(true)}>Настроить виджеты</button>
      {!availableWidgets.length && <button className="text-link" onClick={onOpenExtensions}>Перейти к расширениям</button>}
    </section> : <div className="dashboard-widgets">
      {selectedWidgets.map((selected) => {
        const widget = availableWidgets.find((item) => item.id === selected.id);
        if (!widget) return null;
        return <article className={`panel dashboard-widget widget-size-${selected.size} ${selected.compact ? "widget-compact" : ""}`} style={{ ...getWidgetStyle(selected.size), "--panel": selected.backgroundColor || undefined, "--text": selected.textColor || undefined } as React.CSSProperties} key={widget.id} draggable onDragStart={() => setDraggedId(widget.id)} onDragOver={e => e.preventDefault()} onDrop={() => moveWidget(widget.id)} onDragEnd={() => setDraggedId(null)}>
          {(selected.showPackageLabel !== false || showPicker) && <div className="widget-card-top">
            {selected.showPackageLabel !== false && <span className="overline">{widget.moduleId.toUpperCase()}</span>}
            {showPicker ? <div className="widget-edit-actions"><select aria-label={`Размер виджета ${widget.title}`} value={selected.size} onChange={event => changeWidgetSize(widget.id, event.target.value as DashboardWidgetSize)}>{widget.availableSizes.map(size => <option key={size} value={size}>{sizeLabels[size]}</option>)}</select><button className="widget-remove" onClick={() => removeWidget(widget.id)} aria-label={`Убрать виджет ${widget.title}`}>×</button></div> : null}
          </div>}
          {widget.source === "app" ? <BuiltinDashboardWidget widgetId={widget.id}/> : widget.source === "installed" ? <SandboxedExtensionFrame moduleId={widget.moduleId} widgetId={widget.id} className="extension-runtime-frame widget-runtime-frame" /> : <DevelopmentWidget moduleId={widget.moduleId} widgetId={widget.id} />}
        </article>;
      })}
    </div>}
  </div>;
}
