import { useEffect, useMemo, useState } from "react";

type SearchResult = { id: string; title: string; detail: string; section: string; source: string };
const sections = [
  { id: "Главная", title: "Главная", detail: "Открыть главный экран" },
  { id: "tasks", title: "Задачи", detail: "Открыть расширение Tasks" },
  { id: "timer", title: "Таймер", detail: "Открыть расширение Timer" },
  { id: "sport", title: "Спорт", detail: "Открыть расширение Sport" },
  { id: "economy", title: "Экономика", detail: "Открыть расширение Economy" },
  { id: "notion", title: "Notion", detail: "Открыть заметки и документы" },
  { id: "transport", title: "Транспорт", detail: "Открыть расширение Transport" },
  { id: "Центр", title: "Центр LifeOS", detail: "Активность и связи" },
  { id: "Настройки", title: "Настройки", detail: "Настройки приложения" },
];

function extractStrings(value: unknown, path: string, section: string, results: SearchResult[], depth = 0) {
  if (depth > 5 || results.length > 500) return;
  if (typeof value === "string") {
    const clean = value.trim();
    if (clean.length >= 3 && clean.length < 500 && !clean.startsWith("#")) results.push({ id: `${path}:${results.length}`, title: clean.slice(0, 100), detail: `Данные ${section}`, section, source: path });
    return;
  }
  if (Array.isArray(value)) { value.forEach((item, index) => extractStrings(item, `${path}[${index}]`, section, results, depth + 1)); return; }
  if (value && typeof value === "object") Object.entries(value as Record<string, unknown>).forEach(([key, item]) => extractStrings(item, `${path}.${key}`, section, results, depth + 1));
}

export function GlobalSearch({ open, onClose, onNavigate }: { open: boolean; onClose: () => void; onNavigate: (section: string) => void }) {
  const [query, setQuery] = useState("");
  const [storageResults, setStorageResults] = useState<SearchResult[]>([]);
  useEffect(() => {
    if (!open) return;
    setQuery("");
    const results: SearchResult[] = [];
    const keys = Object.keys(localStorage).filter((key) => key.startsWith("lifeos:") && !key.includes("settings") && !key.includes("dashboard") && !key.includes("sidebar"));
    keys.forEach((key) => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || "null");
        const packageId = key.match(/^lifeos:([^:]+)/)?.[1] || "Главная";
        extractStrings(value, key, packageId, results);
      } catch { /* Ignore non-JSON local preferences. */ }
    });
    setStorageResults(results);
  }, [open]);
  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ru-RU");
    const commands: SearchResult[] = sections.map((item) => ({ ...item, section: item.id, source: "command" }));
    const all = [...commands, ...storageResults];
    if (!normalized) return commands.slice(0, 7);
    return all.filter((item) => `${item.title} ${item.detail} ${item.section}`.toLocaleLowerCase("ru-RU").includes(normalized)).slice(0, 30);
  }, [query, storageResults]);
  useEffect(() => {
    if (!open) return;
    const keydown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="lifeos-search-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="lifeos-search-dialog" role="dialog" aria-modal="true" aria-label="Глобальный поиск"><div className="lifeos-search-input-row"><span>⌕</span><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Поиск по LifeOS…"/><kbd>ESC</kbd></div><div className="lifeos-search-results">{results.length ? results.map((item) => <button key={item.id} onClick={() => { onNavigate(item.section); onClose(); }}><span className="lifeos-search-result-icon">{item.source === "command" ? "↗" : "⌕"}</span><span><b>{item.title}</b><small>{item.detail}</small></span><small>{item.source === "command" ? "Раздел" : "Найдено в данных"}</small></button>) : <div className="lifeos-search-empty">Ничего не найдено</div>}</div><footer>Поиск по разделам и локальным данным · <kbd>⌘ K</kbd></footer></section></div>;
}
