import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ExtensionIcon } from "../ExtensionIcon";
import type { Extension } from "../Extension";
import { getPageStyle } from "../../core/styles/Layout";

type ExtensionsScreenProps = {
  installedExtensions: Extension[];
  availableExtensions: Extension[];
  onInstall: (id: string) => void;
  onUninstall: (id: string) => void;
  onToggleActive: (id: string, active: boolean) => void;
  onSwitchSource: (id: string) => void;
  onClearData: (id: string) => void;
  onClearAllData: () => void;
};
export function ExtensionsScreen({ installedExtensions, availableExtensions, onInstall, onUninstall, onToggleActive, onSwitchSource, onClearData, onClearAllData }: ExtensionsScreenProps) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLocaleLowerCase("ru-RU");
  const matches = (extension: Extension) => !normalized || `${extension.name} ${extension.description} ${extension.id}`.toLocaleLowerCase("ru-RU").includes(normalized);
  const visibleInstalled = useMemo(() => installedExtensions.filter(matches), [installedExtensions, normalized]);
  const visibleAvailable = useMemo(() => availableExtensions.filter(extension => matches(extension) && (!extension.secret || Boolean(normalized))), [availableExtensions, normalized]);
  return <div className="dashboard extensions-page" style={getPageStyle()}>
    <div className="page-heading"><div><div className="overline">НАСТРОЙКА ПРОСТРАНСТВА</div><h1>Расширения</h1><p>Управляйте встроенными пакетами LifeOS и их возможностями.</p></div><div className="extensions-heading-actions"><span className="extension-total">{installedExtensions.length} установлено</span><button className="install-button danger-button" disabled={!installedExtensions.length} onClick={() => { if (window.confirm("Очистить данные всех установленных расширений? Сами расширения останутся установленными.")) onClearAllData(); }}>Очистить все данные</button></div></div>
    <label className="extensions-search"><Search size={17}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Поиск расширений…"/></label>
    <section className="extension-info"><span className="info-icon">✦</span><div><b>Расширения расширяют возможности LifeOS</b><p>Установленный пакет появляется в боковом меню. Его виджеты можно отдельно добавить на главную страницу.</p></div></section>
    {visibleInstalled.length > 0 && <section className="extension-section">
      <div className="section-title"><h2>Установленные</h2><span>{visibleInstalled.length}</span></div>
      <div className="extension-grid">{visibleInstalled.map(extension => <article className="extension-card" key={extension.id}>
        <div className="extension-card-top"><span className={`extension-icon ${extension.color}`}><ExtensionIcon id={extension.id} size={23}/></span><label className="extension-active-toggle" title="Активность пакета"><input type="checkbox" checked={extension.installed} onChange={event => onToggleActive(extension.id, event.target.checked)} /><span /></label></div>
        <h3>{extension.name}</h3><p>{extension.description}</p>
        <div className="extension-card-bottom"><span className="extension-hint">{extension.source === "development" ? "Исходники пакета · dev" : extension.preinstalled ? `В составе LifeOS · v${extension.version || "—"}` : extension.source === "zip" ? `ZIP · v${extension.version || "—"}` : "Доступно в боковом меню"}</span><div className="extension-actions">{extension.hasDevelopment && extension.hasZip && <button className="install-button secondary-button" onClick={() => onSwitchSource(extension.id)}>{extension.source === "zip" ? "Перейти на встроенную" : "Перейти на ZIP-версию"}</button>}<button className="install-button secondary-button" onClick={() => { if (window.confirm(`Очистить все данные пакета «${extension.name}»? Сам пакет останется установленным.`)) onClearData(extension.id); }}>Очистить данные</button>{extension.source === "zip" && <button className="install-button danger-button" onClick={() => onUninstall(extension.id)}>Удалить ZIP</button>}</div></div>
      </article>)}</div>
    </section>}
    <section className="extension-section"><div className="section-title"><h2>Каталог расширений</h2><span>{visibleAvailable.length} доступно</span></div>
      {visibleAvailable.length ? <div className="extension-grid">{visibleAvailable.map(extension => <article className="extension-card" key={extension.id}><div className="extension-card-top"><span className={`extension-icon ${extension.color}`}><ExtensionIcon id={extension.id} size={23}/></span><label className="extension-active-toggle" title="Активировать пакет"><input type="checkbox" checked={false} onChange={event => onToggleActive(extension.id, event.target.checked)} /><span /></label></div><h3>{extension.name}</h3><p>{extension.description}</p><div className="extension-card-bottom"><span className="extension-hint">{extension.secret ? "Скрытый пакет" : "Пакет LifeOS"}</span><span className="extension-hint">Не активен</span></div></article>)}</div> : <div className="empty-catalog">{normalized ? "По вашему запросу ничего не найдено." : "Все доступные расширения уже используются."}</div>}
    </section>
  </div>;
}
