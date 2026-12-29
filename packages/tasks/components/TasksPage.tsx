import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Circle, Flag, Folder, ListTodo, Plus, Sparkles, Sun, Tag, Trash2, X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { createTask, getTasksData, saveTasksData, type LifeTask, type TaskArea, type TaskProject, type TaskRepeat, type TaskStatus } from "../data";
import "./tasks.css";

type View = "today" | "upcoming" | "anytime" | "someday" | "logbook" | "habits" | "statistics" | "project" | "area" | "tag";
const todayKey = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; };
const dateLabel = (value: string | null) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "short" }) : "";
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const priorityNames = ["Без приоритета", "Низкий", "Средний", "Высокий"];
const dayParts = [{id:"morning",label:"Утро"},{id:"day",label:"День"},{id:"evening",label:"Вечер"},{id:"anytime",label:"Без времени"}];
const repeatParts = [{id:"morning",label:"Утро"},{id:"day",label:"День"},{id:"evening",label:"Вечер"},{id:"anytime",label:"Без времени"}];
const weekDays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const getTaskParts = (task: LifeTask): LifeTask["dayPart"][] => {
  const values = task.repeatTimes || [];
  if (values.length === 1 && values[0] === "anytime" && task.dayPart !== "anytime") return [task.dayPart];
  return values.length ? values : [task.dayPart || "anytime"];
};

export default function TasksPage() {
  const [data, setData] = useState(getTasksData);
  const [view, setView] = useState<View>("today");
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [calendarMonth, setCalendarMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(todayKey());
  const [showTypeForm, setShowTypeForm] = useState(false);
  const [typeTitle, setTypeTitle] = useState("");
  const [typeColor, setTypeColor] = useState("#ff7a1a");
  const [typeIcon, setTypeIcon] = useState("✦");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<LifeTask | null>(null);
  const [showProjects, setShowProjects] = useState(false);
  const [showAreas, setShowAreas] = useState(false);
  const [projectTitle, setProjectTitle] = useState("");
  const [areaTitle, setAreaTitle] = useState("");
  const [reminderPermission, setReminderPermission] = useState(typeof Notification === "undefined" ? "unsupported" : Notification.permission);

  useEffect(() => {
    const refresh = () => setData(getTasksData());
    window.addEventListener("lifeos:tasks-updated", refresh);
    return () => window.removeEventListener("lifeos:tasks-updated", refresh);
  }, []);
  useEffect(() => {
    const dayRefresh = window.setInterval(() => setData(getTasksData()), 60000);
    return () => window.clearInterval(dayRefresh);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const now = Date.now();
      const latest = getTasksData();
      const due = latest.tasks.filter(task => task.status !== "completed" && task.reminderAt && new Date(task.reminderAt).getTime() <= now && !localStorage.getItem(`lifeos:tasks:reminded:${task.id}:${task.reminderAt}`));
      due.forEach(task => {
        new Notification("Напоминание LifeOS", { body: task.title });
        localStorage.setItem(`lifeos:tasks:reminded:${task.id}:${task.reminderAt}`, "1");
      });
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const isHabitCompletedToday = (task: LifeTask) => Boolean(task.habit && (task.habitCompletedDates || []).includes(todayKey()));
  const isMissedHabit = (task: LifeTask) => task.habit === true && !isHabitCompletedToday(task) && Boolean((task.scheduledDate || task.deadline) && (task.scheduledDate || task.deadline)! <= todayKey());
  const filteredTasks = useMemo(() => {
    const today = todayKey();
        const filtered = data.tasks.filter(task => {
      if (view === "logbook") return task.status === "completed";
      if (view === "habits") return task.habit === true;
      if (view === "statistics") return false;
      if (task.status === "completed") return false;
      if (view === "today") return Boolean((task.scheduledDate && task.scheduledDate <= today) || (!task.scheduledDate && task.deadline && task.deadline <= today));
      if (view === "upcoming") return Boolean(task.scheduledDate && task.scheduledDate >= today || task.deadline && task.deadline >= today);
      if (view === "anytime") return task.status === "anytime" && !task.scheduledDate && !task.deadline;
      if (view === "someday") return task.status === "someday";
      if (view === "project") return task.projectId === selectedProject;
      if (view === "area") return task.areaId === selectedArea;
      if (view === "tag") return Boolean(selectedTag && task.tags.includes(selectedTag));
      return false;
    });
    if (view === "habits") {
      const grouped = new Map<string, LifeTask>();
      filtered.forEach(task => {
        const key = `${task.habitId || task.id}:${task.dayPart || "anytime"}`;
        const current = grouped.get(key);
        if (!current) grouped.set(key, task);
        else grouped.set(key, { ...(task.updatedAt > current.updatedAt ? task : current), habitCompletedDates: [...new Set([...(current.habitCompletedDates || []), ...(task.habitCompletedDates || [])])].sort() });
      });
      return [...grouped.values()].sort((a,b) => Number(isMissedHabit(b))-Number(isMissedHabit(a)) || b.priority-a.priority || b.createdAt-a.createdAt);
    }
    return filtered.sort((a, b) => Number(isMissedHabit(b)) - Number(isMissedHabit(a)) || b.priority - a.priority || (a.scheduledDate || "9999").localeCompare(b.scheduledDate || "9999") || b.createdAt - a.createdAt);
  }, [data, view, selectedProject, selectedArea, selectedTag]);

  const habitDates = [...new Set(data.tasks.filter(task => task.habit).flatMap(task => task.habitCompletedDates || []))].sort();
  const habitDays = habitDates.length;
  const activeHabitCount = new Set(data.tasks.filter(task => task.habit === true && task.status !== "completed").map(task => `${task.habitId || task.id}:${task.dayPart || "anytime"}`)).size;
  const habitStreak = (() => { let streak = 0; const cursor = new Date(`${todayKey()}T12:00:00`); if (!habitDates.includes(todayKey())) cursor.setDate(cursor.getDate()-1); while (habitDates.includes(`${cursor.getFullYear()}-${String(cursor.getMonth()+1).padStart(2,"0")}-${String(cursor.getDate()).padStart(2,"0")}`)) { streak++; cursor.setDate(cursor.getDate()-1); } return streak; })();
  const count = (predicate: (task: LifeTask) => boolean) => data.tasks.filter(predicate).length;
  const todayCount = count(task => task.status !== "completed" && Boolean((task.scheduledDate && task.scheduledDate <= todayKey()) || (!task.scheduledDate && task.deadline && task.deadline <= todayKey())));
  
  const allTags = useMemo(() => [...new Set(data.tasks.flatMap(task => task.tags))].sort((a,b)=>a.localeCompare(b,"ru")), [data.tasks]);

  function persist(next: typeof data) { setData(next); saveTasksData(next); }
  function openNewTask() {
    const initial = view === "habits" ? { habit: true, repeat: "daily" as const, scheduledDate: todayKey() } : view === "today" ? { scheduledDate: todayKey() } : view === "upcoming" ? { scheduledDate: selectedCalendarDate } : view === "someday" ? { status: "someday" as const } : view === "project" ? { projectId: selectedProject } : view === "area" ? { areaId: selectedArea } : view === "tag" && selectedTag ? { tags: [selectedTag] } : {};
    setEditing(createTask("", initial));
  }
  function addTaskType(event: FormEvent) {
    event.preventDefault(); if (!typeTitle.trim()) return;
    const type = { id: uid(), name: typeTitle.trim(), color: typeColor, icon: typeIcon };
    persist({ ...data, taskTypes: [...data.taskTypes, type] }); setEditing(current => current ? { ...current, taskTypeId: type.id } : current); setTypeTitle(""); setShowTypeForm(false);
  }
  function toggleComplete(task: LifeTask) {
    const today = todayKey();
    const now = Date.now();
    if (task.habit) {
      const dates = new Set(task.habitCompletedDates || []);
      const completed = !dates.has(today);
      if (completed) dates.add(today); else dates.delete(today);
      const habitKey = task.habitId || task.id;
      const updatedTasks = data.tasks.map(item => item.habit && (item.habitId || item.id) === habitKey && (item.dayPart || "anytime") === (task.dayPart || "anytime")
        ? { ...item, status: "anytime" as const, completedAt: completed ? now : null, habitCompletedDates: [...dates].sort(), updatedAt: now }
        : item);
      persist({ ...data, tasks: updatedTasks });
      return;
    }
    const completed = task.status !== "completed";
    const updated = { ...task, status: completed ? "completed" as const : "anytime" as const, completedAt: completed ? now : null, updatedAt: now };
    let tasks = data.tasks.map(item => item.id === task.id ? updated : item);
    if (completed && task.repeat) {
      const base = new Date(`${(task.scheduledDate || task.deadline || today)}T12:00:00`);
      if (task.repeat === "daily") base.setDate(base.getDate() + 1);
      if (task.repeat === "weekly") base.setDate(base.getDate() + 7);
      if (task.repeat === "monthly") { const day = base.getDate(); base.setDate(1); base.setMonth(base.getMonth() + 1); base.setDate(Math.min(day, new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate())); }
      if (task.repeat === "yearly") { const month = base.getMonth(), day = base.getDate(); base.setFullYear(base.getFullYear() + 1); if (base.getMonth() !== month || base.getDate() !== day) base.setDate(0); }
      const nextDate = `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,"0")}-${String(base.getDate()).padStart(2,"0")}`;
      if (!task.repeatEndDate || nextDate <= task.repeatEndDate) {
        tasks = [createTask(task.title, { ...updated, id: uid(), status: "anytime", scheduledDate: nextDate, deadline: task.deadline ? nextDate : null, reminderAt: null, completedAt: null, createdAt: now, updatedAt: now, habit: false, habitId: null }), ...tasks];
      }
    }
    persist({ ...data, tasks });
  }
  function saveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing?.title.trim()) return;
    const selectedParts = getTaskParts(editing).filter((part, index, list) => list.indexOf(part) === index);
    const parts = selectedParts.includes("anytime") || selectedParts.length === 0 ? ["anytime" as const] : selectedParts;
    const now = Date.now();
    const existing = data.tasks.some(task => task.id === editing.id);
    const habitId = editing.habit ? (editing.habitId || uid()) : null;
    const baseTitle = editing.title.trim();
    const nextTasks = [...data.tasks];
    const updatedTasks = parts.map((part, index) => {
      const partTitle = part !== "anytime" ? `${baseTitle} · ${repeatParts.find(item => item.id === part)?.label || "Без времени"}` : baseTitle;
      const id = index === 0 ? editing.id : uid();
      return {
        ...editing,
        id,
        title: partTitle,
        dayPart: part,
        repeatTimes: [part],
        habitId,
        habitCompletedDates: editing.habitCompletedDates || [],
        updatedAt: now,
        createdAt: existing && index === 0 ? editing.createdAt : now,
      };
    });
    if (existing) {
      const first = updatedTasks[0];
      const originalIndex = nextTasks.findIndex(task => task.id === editing.id);
      nextTasks[originalIndex] = first;
      nextTasks.splice(0, 0, ...updatedTasks.slice(1));
    } else nextTasks.unshift(...updatedTasks);
    persist({ ...data, tasks: nextTasks });
    setSelectedId(updatedTasks[0].id); setEditing(null);
  }
  function clearCompleted() { if (!window.confirm("Очистить весь журнал выполненных задач? Это действие нельзя отменить.")) return; persist({ ...data, tasks: data.tasks.filter(task => task.status !== "completed") }); setSelectedId(null); }
  function deleteTask(task: LifeTask) { if (!window.confirm(`Удалить задачу «${task.title}»?`)) return; persist({ ...data, tasks: data.tasks.filter(item => item.id !== task.id) }); if (selectedId === task.id) setSelectedId(null); }
  function toggleChecklistItem(task: LifeTask, itemId: string) { persist({ ...data, tasks: data.tasks.map(item => item.id === task.id ? { ...item, checklist: item.checklist.map(check => check.id === itemId ? { ...check, done: !check.done } : check), updatedAt: Date.now() } : item) }); }
  function addProject(event: FormEvent) { event.preventDefault(); if (!projectTitle.trim()) return; const project: TaskProject = { id: uid(), title: projectTitle.trim(), areaId: selectedArea, notes: "", createdAt: Date.now(), completedAt: null }; persist({ ...data, projects: [...data.projects, project] }); setProjectTitle(""); setShowProjects(false); setSelectedProject(project.id); setView("project"); }
  function addArea(event: FormEvent) { event.preventDefault(); if (!areaTitle.trim()) return; const area: TaskArea = { id: uid(), title: areaTitle.trim(), color: "var(--accent)", createdAt: Date.now() }; persist({ ...data, areas: [...data.areas, area] }); setAreaTitle(""); setShowAreas(false); }
  async function enableReminders() { if (typeof Notification !== "undefined") setReminderPermission(await Notification.requestPermission()); }

  const last7Days = Array.from({ length: 7 }, (_, index) => { const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate() - (6-index)); const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; const next = date.getTime() + 86400000; return { key, label: date.toLocaleDateString("ru-RU", { weekday: "short" }), completed: data.tasks.filter(task => !task.habit && task.completedAt && task.completedAt >= date.getTime() && task.completedAt < next).length, habits: new Set(data.tasks.filter(task => task.habit && (task.habitCompletedDates || []).includes(key)).map(task => `${task.habitId || task.id}:${task.dayPart || "anytime"}`)).size }; });
  const weekCompleted = last7Days.reduce((sum, day) => sum + day.completed, 0);
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0,0,0,0);
  const monthCompleted = data.tasks.filter(task => !task.habit && task.completedAt && task.completedAt >= monthStart.getTime()).length;
  const overdueCount = data.tasks.filter(task => !task.habit && task.status !== "completed" && task.deadline && task.deadline < todayKey()).length;
  const habitCompletions7 = last7Days.reduce((sum, day) => sum + day.habits, 0);
  const habitPossible7 = activeHabitCount * 7;
  const habitRate7 = habitPossible7 ? Math.round(habitCompletions7 / habitPossible7 * 100) : 0;
  const bestHabitStreak = (() => { const dates = new Set(habitDates); let best = 0, run = 0, previous: Date | null = null; for (const value of habitDates) { const date = new Date(`${value}T12:00:00`); if (previous) { const expected = new Date(previous); expected.setDate(expected.getDate()+1); run = expected.toDateString() === date.toDateString() ? run + 1 : 1; } else run = 1; best = Math.max(best, run); previous = date; } return best; })();

  const viewTitle = view === "project" ? data.projects.find(item => item.id === selectedProject)?.title || "Проект" : view === "area" ? data.areas.find(item => item.id === selectedArea)?.title || "Область" : view === "tag" ? `Тег: ${selectedTag || ""}` : ({ today: "Сегодня", upcoming: "Запланированные", anytime: "Когда-нибудь", someday: "Когда-нибудь потом", logbook: "Журнал", habits: "Привычки", statistics: "Статистика" } as Record<string, string>)[view];
  const navButton = (id: View, title: string, icon: ReactNode, badge?: number) => <button className={`tasks-nav-item ${view === id ? "active" : ""}`} onClick={() => { setView(id); setSelectedId(null); setSelectedProject(null); setSelectedArea(null); setSelectedTag(null); }} key={id}>{icon}<span>{title}</span>{badge !== undefined && badge > 0 && <small>{badge}</small>}</button>;

  const calendarStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const calendarOffset = (calendarStart.getDay() + 6) % 7;
  const calendarDays = Array.from({length: Math.ceil((calendarOffset + new Date(calendarMonth.getFullYear(), calendarMonth.getMonth()+1, 0).getDate()) / 7) * 7}, (_,i) => new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), i-calendarOffset+1));
  const calendarTasks = data.tasks.filter(task => task.status !== "completed" && (task.scheduledDate || task.deadline));
  const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  const tasksForDate = (key: string) => calendarTasks.filter(task => task.scheduledDate === key || (!task.scheduledDate && task.deadline === key));
  const selectedType = (taskId: string | null) => data.taskTypes.find(type => type.id === taskId);
  const completedWeek = Array.from({length:7},(_,index)=>{const date=new Date();date.setDate(date.getDate()-(6-index));date.setHours(0,0,0,0);const next=date.getTime()+86400000;return {label:date.toLocaleDateString("ru-RU",{weekday:"short"}),count:data.tasks.filter(task=>task.completedAt&&task.completedAt>=date.getTime()&&task.completedAt<next).length};});
  const completedWeekMax = Math.max(1,...completedWeek.map(item=>item.count));

  return <div className={`tasks-page ${sidebarVisible ? "" : "tasks-sidebar-hidden"}`}>
    {sidebarVisible && <aside className="tasks-sidebar">
      <div className="tasks-brand"><span>☑</span><strong>Задачи</strong></div>
      <nav className="tasks-main-nav">
        {navButton("today", "Сегодня", <Sun size={17}/>, todayCount)}
        {navButton("upcoming", "Запланировано", <CalendarDays size={17}/>)}
        {navButton("anytime", "Когда-нибудь", <ListTodo size={17}/>)}
        {navButton("someday", "Когда-нибудь потом", <Sparkles size={17}/>)}
        {navButton("logbook", "Журнал", <Check size={17}/>)}
        {navButton("habits", "Привычки", <Sparkles size={17}/>, count(task => task.habit === true))}
        {navButton("statistics", "Статистика", <ListTodo size={17}/>)}
      </nav>
      <div className="tasks-sidebar-section"><div className="tasks-sidebar-heading"><span>ПРОЕКТЫ</span><button onClick={() => setShowProjects(true)} title="Новый проект"><Plus size={15}/></button></div>
        {data.projects.map(project => <button key={project.id} className={`tasks-nav-item ${view === "project" && selectedProject === project.id ? "active" : ""}`} onClick={() => { setView("project"); setSelectedProject(project.id); setSelectedArea(null); }}><Folder size={16}/><span>{project.title}</span><small>{count(task => task.projectId === project.id && task.status !== "completed")}</small></button>)}
      </div>
      <div className="tasks-sidebar-section"><div className="tasks-sidebar-heading"><span>ОБЛАСТИ</span><button onClick={() => setShowAreas(true)} title="Новая область"><Plus size={15}/></button></div>
        {data.areas.map(area => <button key={area.id} className={`tasks-nav-item ${view === "area" && selectedArea === area.id ? "active" : ""}`} onClick={() => { setView("area"); setSelectedArea(area.id); setSelectedProject(null); }}><Circle size={12}/><span>{area.title}</span></button>)}
      </div>
      {allTags.length > 0 && <div className="tasks-sidebar-section"><div className="tasks-sidebar-heading"><span>ТЕГИ</span><Tag size={13}/></div>{allTags.map(tag => <button key={tag} className={`tasks-nav-item ${view === "tag" && selectedTag === tag ? "active" : ""}`} onClick={() => { setView("tag"); setSelectedTag(tag); setSelectedProject(null); setSelectedArea(null); }}><Tag size={14}/><span>{tag}</span><small>{count(task => task.tags.includes(tag) && task.status !== "completed")}</small></button>)}</div>}
      <div className="tasks-sidebar-foot"><span>LifeOS Tasks</span><small>{data.tasks.filter(task => task.status === "completed").length} выполнено</small></div>
    </aside>}
    <main className="tasks-content">
      <header className="tasks-header"><div className="tasks-header-title"><button className="tasks-sidebar-toggle" onClick={() => setSidebarVisible(value => !value)} title={sidebarVisible ? "Скрыть боковое меню" : "Показать боковое меню"}>{sidebarVisible ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}</button><div><div className="tasks-overline">ПЛАНИРОВАНИЕ</div><h1>{viewTitle}</h1><p>{view === "today" ? "Сосредоточьтесь на главном сегодня." : view === "upcoming" ? "Планируйте дела в календаре." : "Ваши задачи, проекты и планы в одном месте."}</p></div></div><div className="tasks-header-actions">{reminderPermission === "default" && <button className="tasks-icon-button" onClick={enableReminders} title="Включить уведомления"><Bell size={17}/></button>}</div></header>
      <div className="tasks-list-heading"><span>{view === "upcoming" ? "Календарь задач" : view === "statistics" ? "Сводка по задачам и привычкам" : `${filteredTasks.length} ${filteredTasks.length === 1 ? "задача" : "задач"}`}</span><div className="tasks-list-actions">{view === "logbook" && <button className="tasks-clear-button" onClick={clearCompleted}><Trash2 size={14}/> Очистить</button>}{view !== "statistics" && <button className="tasks-new-button" onClick={openNewTask}><Plus size={16}/> Новая задача</button>}</div></div>
      {view === "habits" && <section className="tasks-habit-summary"><div><small>Дней с выполненными привычками</small><strong>{habitDays}</strong></div><div><small>Текущая серия</small><strong>{habitStreak} дн.</strong></div><div><small>Активных привычек</small><strong>{activeHabitCount}</strong></div></section>}
      {view === "logbook" && <><section className="tasks-logbook-summary"><div><small>Выполнено</small><strong>{data.tasks.filter(task=>task.status==="completed").length}</strong></div><div><small>В работе</small><strong>{data.tasks.filter(task=>task.status!=="completed").length}</strong></div><div><small>С просрочкой</small><strong>{data.tasks.filter(task=>task.status!=="completed"&&task.deadline&&task.deadline<todayKey()).length}</strong></div></section><section className="tasks-completed-chart"><b>Выполнено за последние 7 дней</b><div>{completedWeek.map((item,index)=><span key={`${item.label}-${index}`}><i style={{height:`${Math.max(item.count?8:3,item.count/completedWeekMax*100)}%`}}/><small>{item.label}</small><em>{item.count||""}</em></span>)}</div></section></>}
      {view === "statistics" ? <section className="tasks-statistics"><div className="tasks-stat-grid"><article><small>Выполнено за 7 дней</small><strong>{weekCompleted}</strong></article><article><small>Выполнено за месяц</small><strong>{monthCompleted}</strong></article><article><small>Просрочено</small><strong>{overdueCount}</strong></article><article><small>Привычки за 7 дней</small><strong>{habitRate7}%</strong></article><article><small>Дней с привычками</small><strong>{habitDays}</strong></article><article><small>Лучшая серия</small><strong>{bestHabitStreak} дн.</strong></article></div><section className="tasks-completed-chart"><b>Активность за последние 7 дней</b><div>{last7Days.map((item,index)=><span key={`${item.key}-${index}`}><i style={{height:`${Math.max(item.completed?8:3,item.completed/Math.max(1,...last7Days.map(day=>day.completed))*100)}%`}}/><small>{item.label}</small><em>{item.completed || ""}</em></span>)}</div></section><section className="tasks-stat-habits"><b>Выполнение привычек по дням</b><div>{last7Days.map(day=><span key={day.key}><small>{day.label}</small><strong>{day.habits}</strong></span>)}</div></section></section> : view === "upcoming" ? <section className="tasks-calendar"><header><button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth()-1, 1))}><ChevronLeft size={17}/></button><strong>{calendarMonth.toLocaleDateString("ru-RU",{month:"long",year:"numeric"})}</strong><button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth()+1, 1))}><ChevronRight size={17}/></button></header><div className="tasks-calendar-grid">{weekDays.map(day=><div className="tasks-calendar-weekday" key={day}>{day}</div>)}{calendarDays.map(date=>{const key=dateKey(date);const items=tasksForDate(key);return <button key={key} className={`tasks-calendar-day ${date.getMonth()!==calendarMonth.getMonth()?"muted":""} ${selectedCalendarDate===key?"selected":""}`} onClick={()=>setSelectedCalendarDate(key)}><b>{date.getDate()}</b><div>{items.map(task=><span key={task.id} className="tasks-calendar-event" style={{"--task-color":selectedType(task.taskTypeId)?.color||"var(--accent)"} as React.CSSProperties}><i/>{task.title}<small>{task.notes || ""}</small><em>{dayParts.find(part=>part.id===task.dayPart)?.label || "Без времени"}{task.repeat ? ` · ${(task.repeatTimes || ["anytime"]).map(value => repeatParts.find(part => part.id === value)?.label || "Любое время").join(", ")} · ${task.repeatCount || 1} повт.` : ""}</em></span>)}</div></button>})}</div><div className="tasks-calendar-selected"><b>{dateLabel(selectedCalendarDate)}</b><span>{tasksForDate(selectedCalendarDate).length} задач</span><button onClick={openNewTask}><Plus size={14}/> Добавить на этот день</button></div></section> : filteredTasks.length ? <div className="tasks-list">{filteredTasks.map(task => <div className="tasks-row-wrap" key={task.id}><article className={`tasks-row ${selectedId === task.id ? "selected" : ""} ${(task.habit ? isHabitCompletedToday(task) : task.status === "completed") ? "completed" : ""} ${isMissedHabit(task) ? "habit-missed" : ""}`} key={task.id}>
        <button className="tasks-check" onClick={() => toggleComplete(task)} aria-label="Отметить выполненной">{(task.habit ? isHabitCompletedToday(task) : task.status === "completed") ? <Check size={14}/> : <Circle size={17}/>}</button>
        <button className="tasks-row-main" onClick={() => setSelectedId(selectedId === task.id ? null : task.id)}><strong>{task.habit && <span className="tasks-habit-mark" title="Привычка">✦</span>}{selectedType(task.taskTypeId)?.icon && <span className="tasks-type-icon" style={{color:selectedType(task.taskTypeId)?.color}}>{selectedType(task.taskTypeId)?.icon}</span>}{task.title}</strong><span>{task.notes || [task.projectId && data.projects.find(p => p.id === task.projectId)?.title, task.tags.join(" · ")].filter(Boolean).join(" · ")}</span></button>
        {task.priority > 0 && <span className={`tasks-priority priority-${task.priority}`} title={priorityNames[task.priority]}><Flag size={14}/></span>}
        {(task.scheduledDate || task.deadline) && <time className={task.deadline && task.deadline < todayKey() ? "overdue" : ""}>{dateLabel(task.deadline || task.scheduledDate)}</time>}
        {task.repeat && <span className="tasks-repeat" title="Повторяется">↻</span>}{isMissedHabit(task) && <span className="tasks-habit-missed-label">Не выполнена</span>}
        <button className="tasks-edit" onClick={() => setEditing(task)} title="Редактировать"><ChevronRight size={17}/></button>
      </article>{selectedId === task.id && task.checklist.length > 0 && <div className="tasks-inline-subtasks">{[...task.checklist].sort((a,b)=>Number(a.done)-Number(b.done)).map(item=><label className={`tasks-inline-subtask ${item.done?"done":""}`} key={item.id}><span>{item.title}</span><input type="checkbox" checked={item.done} onChange={()=>toggleChecklistItem(task,item.id)} aria-label={`Выполнить: ${item.title}`}/></label>)}</div>}</div>)}</div> : <div className="tasks-empty"><div><ListTodo size={28}/></div><h2>{view === "today" ? "На сегодня всё" : "Здесь пока пусто"}</h2><p>Добавьте задачу, чтобы спланировать следующий шаг.</p></div>}

    </main>
    {editing && <div className="tasks-modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(null); }}><form className="tasks-modal" onSubmit={saveTask}>
      <header><h2>{data.tasks.some(task => task.id === editing.id) ? "Редактировать задачу" : "Новая задача"}</h2><button type="button" onClick={() => setEditing(null)}><X size={18}/></button></header>
      <div className="tasks-editor-grid"><div className="tasks-editor-settings">
      <label className="tasks-field">Название<input autoFocus required value={editing.title} onChange={event => setEditing({ ...editing, title: event.target.value })} placeholder="Что нужно сделать?"/></label>
      <label className="tasks-field">Заметки<textarea rows={3} value={editing.notes} onChange={event => setEditing({ ...editing, notes: event.target.value })} placeholder="Дополнительные детали"/></label>
      <div className="tasks-form-grid"><label className="tasks-field">Запланировать<input type="date" value={editing.scheduledDate || ""} onChange={event => setEditing({ ...editing, scheduledDate: event.target.value || null, status: event.target.value ? "anytime" : editing.status })}/></label><label className="tasks-field">Срок выполнения<input type="date" value={editing.deadline || ""} onChange={event => setEditing({ ...editing, deadline: event.target.value || null })}/></label></div>
      <div className="tasks-form-grid"><label className="tasks-field">Проект<select value={editing.projectId || ""} onChange={event => setEditing({ ...editing, projectId: event.target.value || null })}><option value="">Без проекта</option>{data.projects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label className="tasks-field">Область<select value={editing.areaId || ""} onChange={event => setEditing({ ...editing, areaId: event.target.value || null })}><option value="">Без области</option>{data.areas.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label></div>
      <div className="tasks-form-grid"><label className="tasks-field">Приоритет<select value={editing.priority} onChange={event => setEditing({ ...editing, priority: Number(event.target.value) as LifeTask["priority"] })}>{priorityNames.map((name,index) => <option key={name} value={index}>{name}</option>)}</select></label><div className="tasks-field"><span>Части дня</span><small>Выбранные части дня создадут отдельные задачи с пометкой в заголовке.</small></div></div>
      <div className="tasks-form-grid"><label className="tasks-habit-toggle"><input type="checkbox" checked={editing.habit === true} onChange={event => setEditing({ ...editing, habit: event.target.checked, habitId: event.target.checked ? (editing.habitId || uid()) : null, repeat: event.target.checked && !editing.repeat ? "daily" : editing.repeat })}/><span><b>Привычка</b><small>Показывать в отдельном разделе и учитывать статистику выполнения</small></span></label>
      <label className="tasks-field">Тип задачи<select value={editing.taskTypeId || ""} onChange={event => setEditing({ ...editing, taskTypeId: event.target.value || null })}><option value="">Без типа</option>{data.taskTypes.map(type=><option key={type.id} value={type.id}>{type.icon} {type.name}</option>)}</select></label><button type="button" className="tasks-create-type" onClick={()=>setShowTypeForm(true)}>＋ Создать тип</button></div>
      <div className="tasks-form-grid"><label className="tasks-field">Повторять<select value={editing.repeat || ""} onChange={event => setEditing({ ...editing, repeat: (event.target.value || null) as TaskRepeat | null })}><option value="">Не повторять</option><option value="daily">Каждый день</option><option value="weekly">Каждую неделю</option><option value="monthly">Каждый месяц</option><option value="yearly">Каждый год</option></select></label><label className="tasks-field">Количество повторений<input type="number" min="1" value={editing.repeatCount || 1} onChange={event => setEditing({ ...editing, repeatCount: Math.max(1, Number(event.target.value) || 1) })}/></label></div>
      <fieldset className="tasks-field tasks-repeat-times"><legend>Создать отдельные задачи для частей дня</legend><div>{repeatParts.map(part=><label key={part.id}><input type="checkbox" checked={getTaskParts(editing).includes(part.id as LifeTask["dayPart"])} onChange={event=>{const current: LifeTask["dayPart"][] = getTaskParts(editing);const next: LifeTask["dayPart"][] = event.target.checked?(part.id==="anytime"?["anytime"]:[...current.filter(value=>value!=="anytime"&&value!==part.id),part.id as LifeTask["dayPart"]]):current.filter(value=>value!==part.id);setEditing({...editing,repeatTimes:next.length?next:["anytime"]});}}/><span>{part.label}</span></label>)}</div></fieldset>{editing.repeat && <label className="tasks-field">Повторять до<input type="date" value={editing.repeatEndDate || ""} onChange={event=>setEditing({...editing,repeatEndDate:event.target.value||null})}/></label>}
      <div className="tasks-form-grid"><label className="tasks-field">Список тегов<input value={editing.tags.join(", ")} onChange={event => setEditing({ ...editing, tags: event.target.value.split(",").map(item => item.trim()).filter(Boolean) })} placeholder="работа, личное"/></label><label className="tasks-field">Напоминание<input type="datetime-local" value={editing.reminderAt || ""} onChange={event => setEditing({ ...editing, reminderAt: event.target.value || null })}/></label></div>
      <div className="tasks-field tasks-subtasks-field"><span>Подзадачи</span><button type="button" className="tasks-add-subtask" onClick={()=>setEditing({...editing,checklist:[...editing.checklist,{id:uid(),title:"",done:false}]})}><Plus size={14}/> Добавить подзадачу</button>{editing.checklist.map(item=><div className="tasks-subtask-edit-row" key={item.id}><input aria-label="Название подзадачи" value={item.title} onChange={event=>setEditing({...editing,checklist:editing.checklist.map(check=>check.id===item.id?{...check,title:event.target.value}:check)})} placeholder="Название подзадачи"/><label><input type="checkbox" checked={item.done} onChange={event=>setEditing({...editing,checklist:editing.checklist.map(check=>check.id===item.id?{...check,done:event.target.checked}:check)})}/></label><button type="button" aria-label="Удалить подзадачу" onClick={()=>setEditing({...editing,checklist:editing.checklist.filter(check=>check.id!==item.id)})}>×</button></div>)}</div>
      <label className="tasks-field">Планирование<select value={editing.status} onChange={event => setEditing({ ...editing, status: event.target.value as TaskStatus })}><option value="anytime">Когда-нибудь</option><option value="someday">Когда-нибудь потом</option><option value="completed">Журнал</option></select></label>
      </div><aside className="tasks-live-preview"><span className="tasks-preview-label">ПРЕДПРОСМОТР</span><article className="tasks-preview-card"><div className="tasks-preview-top"><span className={`tasks-priority priority-${editing.priority}`}><Flag size={13}/>{priorityNames[editing.priority]}</span>{editing.taskTypeId && <span>{selectedType(editing.taskTypeId)?.icon} {selectedType(editing.taskTypeId)?.name}</span>}</div><h3>{editing.title.trim() || "Название задачи"}{getTaskParts(editing).some(part => part !== "anytime") ? ` · ${getTaskParts(editing).map(part => repeatParts.find(item => item.id === part)?.label).join(" / ")}` : ""}</h3><p>{editing.notes || "Заметки и детали появятся здесь."}</p>{editing.checklist.length>0&&<div className="tasks-preview-subtasks">{editing.checklist.map(item=><span key={item.id} className={item.done?"done":""}><i>{item.done?"✓":"○"}</i>{item.title||"Новая подзадача"}</span>)}</div>}<div className="tasks-preview-meta">{editing.scheduledDate&&<span><CalendarDays size={13}/>{dateLabel(editing.scheduledDate)}</span>}<span>{getTaskParts(editing).map(value=>repeatParts.find(part=>part.id===value)?.label||"Без времени").join(" / ")}</span>{editing.repeat&&<span>↻ {({daily:"Ежедневно",weekly:"Еженедельно",monthly:"Ежемесячно",yearly:"Ежегодно"} as Record<string,string>)[editing.repeat]}</span>}{editing.habit&&<span>✦ Привычка</span>}</div></article></aside></div>
      <footer><button type="button" className="tasks-delete-button" onClick={() => { if (data.tasks.some(task => task.id === editing.id)) deleteTask(editing); setEditing(null); }}><Trash2 size={15}/> Удалить</button><span/><button type="button" className="tasks-cancel-button" onClick={() => setEditing(null)}>Отмена</button><button type="submit" className="tasks-save-button">Сохранить</button></footer>
    </form></div>}
    {showTypeForm && <div className="tasks-modal-backdrop"><form className="tasks-modal tasks-small-modal" onSubmit={addTaskType}><header><h2>Новый тип задачи</h2><button type="button" onClick={()=>setShowTypeForm(false)}><X size={18}/></button></header><label className="tasks-field">Название<input autoFocus value={typeTitle} onChange={event=>setTypeTitle(event.target.value)} placeholder="Например, Работа"/></label><div className="tasks-form-grid"><label className="tasks-field">Цвет<input type="color" value={typeColor} onChange={event=>setTypeColor(event.target.value)}/></label><label className="tasks-field">Иконка<input value={typeIcon} onChange={event=>setTypeIcon(event.target.value)} maxLength={4}/></label></div><footer><span/><button type="button" className="tasks-cancel-button" onClick={()=>setShowTypeForm(false)}>Отмена</button><button className="tasks-save-button">Создать</button></footer></form></div>}
    {showProjects && <div className="tasks-modal-backdrop"><form className="tasks-modal tasks-small-modal" onSubmit={addProject}><header><h2>Новый проект</h2><button type="button" onClick={() => setShowProjects(false)}><X size={18}/></button></header><label className="tasks-field">Название проекта<input autoFocus value={projectTitle} onChange={event => setProjectTitle(event.target.value)} placeholder="Например, Ремонт"/></label><footer><span/><button type="button" className="tasks-cancel-button" onClick={() => setShowProjects(false)}>Отмена</button><button className="tasks-save-button">Создать</button></footer></form></div>}
    {showAreas && <div className="tasks-modal-backdrop"><form className="tasks-modal tasks-small-modal" onSubmit={addArea}><header><h2>Новая область</h2><button type="button" onClick={() => setShowAreas(false)}><X size={18}/></button></header><label className="tasks-field">Название области<input autoFocus value={areaTitle} onChange={event => setAreaTitle(event.target.value)} placeholder="Например, Работа"/></label><footer><span/><button type="button" className="tasks-cancel-button" onClick={() => setShowAreas(false)}>Отмена</button><button className="tasks-save-button">Создать</button></footer></form></div>}
  </div>;
}
