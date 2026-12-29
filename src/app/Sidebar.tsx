import { useEffect, useMemo, useState } from "react";
import type { DragEvent } from "react";
import { ExtensionIcon } from "./ExtensionIcon";
import { Blocks, Settings } from "lucide-react";
import type { Extension } from "./Extension";
import { ProfileCard } from "./ProfileCard";

type SidebarProps = { active: string; extensions: Extension[]; collapsed: boolean; onToggleCollapsed: () => void; onNavigate: (section: string) => void };
const ORDER_KEY = "lifeos:sidebar-extension-order";
function readOrder(): string[] { try { const value = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]"); return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []; } catch { return []; } }
export function Sidebar({ active, extensions, collapsed, onToggleCollapsed, onNavigate }: SidebarProps) {
  const [order, setOrder] = useState<string[]>(readOrder);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const orderedExtensions = useMemo(() => [...extensions].sort((a, b) => {
    const ai = order.indexOf(a.id); const bi = order.indexOf(b.id);
    return (ai < 0 ? Number.MAX_SAFE_INTEGER : ai) - (bi < 0 ? Number.MAX_SAFE_INTEGER : bi);
  }), [extensions, order]);
  useEffect(() => {
    const next = [...order.filter(id => extensions.some(item => item.id === id)), ...extensions.map(item => item.id).filter(id => !order.includes(id))];
    if (next.join("|") !== order.join("|")) setOrder(next);
  }, [extensions]);
  useEffect(() => { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); }, [order]);
  function dropOn(targetId: string, event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!draggedId || draggedId === targetId) return;
    const next = [...orderedExtensions.map(item => item.id)];
    const from = next.indexOf(draggedId); const to = next.indexOf(targetId);
    if (from < 0 || to < 0) return;
    next.splice(from, 1); next.splice(to, 0, draggedId); setOrder(next); setDraggedId(null);
  }
  return <aside className={`sidebar ${collapsed ? "is-collapsed" : ""}`}>
    <div className="brand">
      <button className="brand-home" type="button" onClick={() => onNavigate("Главная")} title="Открыть главную"><span className="brand-mark">L</span>{!collapsed && <span>LifeOS</span>}</button>
      <button className="sidebar-collapse" type="button" onClick={onToggleCollapsed} title={collapsed ? "Развернуть меню" : "Свернуть меню"} aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}>{collapsed ? "›" : "‹"}</button>
    </div>
    <nav className="navigation" aria-label="Разделы приложения">
      {orderedExtensions.map(extension => <button title={extension.name} key={extension.id} draggable className={`nav-item ${(active === extension.id || active === extension.name) ? "active" : ""} ${draggedId === extension.id ? "nav-item-dragging" : ""}`} onClick={() => onNavigate(extension.id)} onDragStart={event => { setDraggedId(extension.id); event.dataTransfer.effectAllowed = "move"; }} onDragOver={event => event.preventDefault()} onDrop={event => dropOn(extension.id, event)} onDragEnd={() => setDraggedId(null)}><span className="nav-icon"><ExtensionIcon id={extension.id} size={18}/></span><span className="nav-label">{extension.name}</span>{!collapsed && <span className="nav-drag-handle" aria-hidden="true">⠿</span>}</button>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="sidebar-fixed-navigation"><div className="nav-divider" />
        <button title="Настройки" className={`nav-item ${active === "Настройки" ? "active" : ""}`} onClick={() => onNavigate("Настройки")}><span className="nav-icon"><Settings size={18}/></span><span className="nav-label">Настройки</span></button>
        <button title="Расширения" className={`nav-item ${active === "Расширения" ? "active" : ""}`} onClick={() => onNavigate("Расширения")}><span className="nav-icon"><Blocks size={18}/></span><span className="nav-label">Расширения</span></button>
      </div>
      {!collapsed && <button className={`sync-card ${active === "Синхронизация" ? "active" : ""}`} onClick={() => onNavigate("Синхронизация")}><span className="status-dot"/><div><b>Синхронизация</b><small>Резервная копия</small></div></button>}
      <ProfileCard name="Мой профиль" subtitle="Личный аккаунт" initials="М" collapsed={collapsed} onClick={() => onNavigate("Профиль")} />
    </div>
  </aside>;
}
