
import { useCallback, useEffect, useRef, useState } from "react";
import "../global.css";
import {
  Target,
  Brain,
  BookOpen,
  Code2,
  BriefcaseBusiness,
  Laptop,
  Dumbbell,
  Bike,
  Music,
  Gamepad2,
  Heart,
  Coffee,
  Pencil,
  Timer,
  Activity,
  Check,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  Pencil as EditIcon,
  type LucideIcon
} from "lucide-react";

import {
  getData,
  saveData,
  DEFAULT_ACTIVITY_COLOR,
  DEFAULT_ACTIVITY_ICON,
  type TimerActivity,
  type TimerSession
} from "../data";

type TimerPage = "timer" | "activities" | "statistics" | "history";
type TimerMode = "free" | "pomodoro";

const ACTIVITY_COLORS = [
  "#3B82F6", "#8B5CF6", "#EC4899", "#EF4444",
  "#F97316", "#EAB308", "#22C55E", "#14B8A6",
  "#06B6D4", "#64748B"
];

const ACTIVITY_ICONS: {
  id: string;
  title: string;
  icon: LucideIcon;
}[] = [
  { id: "target", title: "Цель", icon: Target },
  { id: "brain", title: "Мышление", icon: Brain },
  { id: "book", title: "Книга", icon: BookOpen },
  { id: "code", title: "Программирование", icon: Code2 },
  { id: "work", title: "Работа", icon: BriefcaseBusiness },
  { id: "laptop", title: "Компьютер", icon: Laptop },
  { id: "sport", title: "Спорт", icon: Dumbbell },
  { id: "bike", title: "Велосипед", icon: Bike },
  { id: "music", title: "Музыка", icon: Music },
  { id: "game", title: "Игры", icon: Gamepad2 },
  { id: "heart", title: "Здоровье", icon: Heart },
  { id: "coffee", title: "Отдых", icon: Coffee },
  { id: "pencil", title: "Творчество", icon: Pencil },
  { id: "timer", title: "Таймер", icon: Timer },
  { id: "activity", title: "Активность", icon: Activity }
];

const formatTime = (seconds: number) => {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;

  return [h, m, s]
    .map(value => String(value).padStart(2, "0"))
    .join(":");
};

const formatDate = (timestamp: number) =>
  new Date(timestamp).toLocaleString();

const ACTIVE_TIMER_KEY = "lifeos:timer:active-session";

function ActivityIcon({
  name,
  size = 20
}: {
  name: string;
  size?: number;
}) {
  const Icon = ACTIVITY_ICONS.find(
    item => item.id === name
  )?.icon ?? Target;

  return <Icon size={size} />;
}

function ActivityBadge({
  color,
  icon,
  size = 42
}: {
  color: string;
  icon: string;
  size?: number;
}) {
  return (
    <div
      className="timer-activity-badge"
      style={{
        width: size,
        height: size,
        color,
        backgroundColor: `${color}20`
      }}
    >
      <ActivityIcon name={icon} size={size * 0.48} />
    </div>
  );
}

function ActivityAppearancePicker({
  color,
  icon,
  title,
  onColorChange,
  onIconChange
}: {
  color: string;
  icon: string;
  title: string;
  onColorChange: (value: string) => void;
  onIconChange: (value: string) => void;
}) {
  return (
    <div className="timer-appearance-picker">
      <div className="timer-picker-section">
        <div className="timer-picker-title">
          Цвет занятия
        </div>

        <div className="timer-color-list">
          {ACTIVITY_COLORS.map(item => (
            <button
              key={item}
              type="button"
              title={item}
              aria-label={`Выбрать цвет ${item}`}
              className={`timer-color-option ${
                color === item ? "selected" : ""
              }`}
              style={{ backgroundColor: item }}
              onClick={() => onColorChange(item)}
            />
          ))}
        </div>
      </div>

      <div className="timer-picker-section">
        <div className="timer-picker-title">
          Иконка занятия
        </div>

        <div className="timer-icon-list">
          {ACTIVITY_ICONS.map(item => {
            const Icon = item.icon;
            const active = icon === item.id;

            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                aria-label={item.title}
                className={`timer-icon-option ${
                  active ? "selected" : ""
                }`}
                style={{
                  "--activity-color": color
                } as React.CSSProperties}
                onClick={() => onIconChange(item.id)}
              >
                <Icon size={21} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="timer-appearance-preview">
        <ActivityBadge color={color} icon={icon} />

        <div>
          <strong>{title}</strong>
        </div>
      </div>
    </div>
  );
}

export default function TimerPage() {
  const [data, setData] = useState(getData);

  const [page, setPage] = useState<TimerPage>("timer");
  const [mode, setMode] = useState<TimerMode>("free");
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);

  const [selected, setSelected] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);

  const startedAt = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_ACTIVITY_COLOR);
  const [newIcon, setNewIcon] = useState(DEFAULT_ACTIVITY_ICON);

  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editColor, setEditColor] = useState(DEFAULT_ACTIVITY_COLOR);
  const [editIcon, setEditIcon] = useState(DEFAULT_ACTIVITY_ICON);

  const [historyFilter, setHistoryFilter] = useState("");

  const updateData = useCallback((next: typeof data) => {
    saveData(next);
    setData(next);
  }, []);

  const reset = useCallback(() => {
    startedAt.current = null;
    elapsedRef.current = 0;
    localStorage.removeItem(ACTIVE_TIMER_KEY);
    setElapsed(0);
    setRunning(false);
    setPaused(false);
  }, []);

  const finish = useCallback((completed = false) => {
    const now = Date.now();

    const duration =
      elapsedRef.current +
      (running && startedAt.current !== null
        ? Math.floor((now - startedAt.current) / 1000)
        : 0);

    const activity = data.activities.find(
      item => item.id === selected
    );

    if (duration > 0 && activity) {
      const session: TimerSession = {
        id: crypto.randomUUID(),
        activityId: activity.id,
        activityTitle: activity.title,
        activityColor: activity.color || DEFAULT_ACTIVITY_COLOR,
        activityIcon: activity.icon || DEFAULT_ACTIVITY_ICON,
        duration,
        startedAt: now - duration * 1000,
        finishedAt: now
      };

      updateData({
        ...data,
        history: [...data.history, session]
      });
    }

    reset();

    if (completed) {
      setPage("timer");
    }
  }, [data, selected, running, reset, updateData]);

  useEffect(() => {
    const raw = localStorage.getItem(ACTIVE_TIMER_KEY);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { mode?: TimerMode; selected?: string; pomodoroMinutes?: number; elapsedSeconds?: number; startedAt?: number | null; running?: boolean; paused?: boolean };
      const restoredMode: TimerMode = saved.mode === "pomodoro" ? "pomodoro" : "free";
      const restoredMinutes = Math.max(1, Number(saved.pomodoroMinutes) || 25);
      const baseElapsed = Math.max(0, Number(saved.elapsedSeconds) || 0);
      const totalElapsed = baseElapsed + (saved.running && saved.startedAt ? Math.max(0, Math.floor((Date.now() - saved.startedAt) / 1000)) : 0);
      const activityId = saved.selected || "";
      setMode(restoredMode); setPomodoroMinutes(restoredMinutes); setSelected(activityId);
      if (saved.running && restoredMode === "pomodoro" && totalElapsed >= restoredMinutes * 60) {
        const activity = data.activities.find(item => item.id === activityId);
        if (activity) {
          const finishedAt = Date.now();
          const duration = restoredMinutes * 60;
          const session: TimerSession = { id: crypto.randomUUID(), activityId: activity.id, activityTitle: activity.title, activityColor: activity.color || DEFAULT_ACTIVITY_COLOR, activityIcon: activity.icon || DEFAULT_ACTIVITY_ICON, duration, startedAt: finishedAt - duration * 1000, finishedAt };
          updateData({ ...data, history: [...data.history, session] });
        }
        localStorage.removeItem(ACTIVE_TIMER_KEY);
        elapsedRef.current = 0; setElapsed(0); setRunning(false); setPaused(false);
        return;
      }
      elapsedRef.current = saved.running ? baseElapsed : totalElapsed;
      setElapsed(totalElapsed);
      if (saved.running && saved.startedAt) { startedAt.current = saved.startedAt; setRunning(true); setPaused(false); }
      else { startedAt.current = null; setRunning(false); setPaused(Boolean(saved.paused || totalElapsed > 0)); }
    } catch { localStorage.removeItem(ACTIVE_TIMER_KEY); }
  // Restore exactly once on mount; data is the initial locally stored history.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!running) return;

    const interval = window.setInterval(() => {
      if (startedAt.current === null) return;

      const seconds =
        elapsedRef.current +
        Math.floor((Date.now() - startedAt.current) / 1000);

      setElapsed(seconds);

      if (mode === "pomodoro" && seconds >= pomodoroMinutes * 60) {
        finish(true);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [running, mode, pomodoroMinutes, finish]);

  const start = () => {
    if (!selected || running) return;

    startedAt.current = Date.now();
    localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify({ mode, selected, pomodoroMinutes, elapsedSeconds: elapsedRef.current, startedAt: startedAt.current, running: true, paused: false }));
    setRunning(true);
    setPaused(false);
  };

  const pause = () => {
    if (!running || startedAt.current === null) return;

    elapsedRef.current += Math.floor(
      (Date.now() - startedAt.current) / 1000
    );

    startedAt.current = null;
    setElapsed(elapsedRef.current);
    localStorage.setItem(ACTIVE_TIMER_KEY, JSON.stringify({ mode, selected, pomodoroMinutes, elapsedSeconds: elapsedRef.current, startedAt: null, running: false, paused: true }));
    setRunning(false);
    setPaused(true);
  };

  const addActivity = () => {
    const title = newTitle.trim();
    if (!title) return;

    const activity: TimerActivity = {
      id: crypto.randomUUID(),
      title,
      color: newColor,
      icon: newIcon,
      createdAt: Date.now()
    };

    updateData({
      ...data,
      activities: [...data.activities, activity]
    });

    setSelected(activity.id);
    setNewTitle("");
    setNewColor(DEFAULT_ACTIVITY_COLOR);
    setNewIcon(DEFAULT_ACTIVITY_ICON);
    setShowCreate(false);
  };

  const saveActivity = (id: string) => {
    const title = editTitle.trim();
    if (!title) return;

    updateData({
      ...data,
      activities: data.activities.map(item =>
        item.id === id
          ? { ...item, title, color: editColor, icon: editIcon }
          : item
      )
    });

    setEditing(null);
  };

  const deleteActivity = (id: string) => {
    if (running || paused) return;

    updateData({
      ...data,
      activities: data.activities.filter(item => item.id !== id)
    });

    if (selected === id) setSelected("");
  };

  const deleteSession = (id: string) => {
    updateData({
      ...data,
      history: data.history.filter(item => item.id !== id)
    });
  };

  const totalTime = data.history.reduce(
    (sum, item) => sum + item.duration,
    0
  );

  const average = data.history.length
    ? Math.floor(totalTime / data.history.length)
    : 0;

  const filteredHistory = [...data.history]
    .reverse()
    .filter(item =>
      !historyFilter || item.activityId === historyFilter
    );

  const weeklyTotals = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(); day.setDate(day.getDate() - (6 - index));
    const start = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
    const end = start + 86400000;
    return { label: day.toLocaleDateString("ru-RU", { weekday: "short" }), seconds: data.history.filter(item => item.finishedAt >= start && item.finishedAt < end).reduce((sum, item) => sum + item.duration, 0) };
  });
  const weeklyMax = Math.max(1, ...weeklyTotals.map(item => item.seconds));

  const selectedActivity = data.activities.find(
    item => item.id === selected
  );

  const navItems: { id: TimerPage; title: string }[] = [
    { id: "timer", title: "Таймер" },
    { id: "activities", title: "Занятия" },
    { id: "statistics", title: "Статистика" },
    { id: "history", title: "История" }
  ];

  return (
    <div className="timer-page">
      <div className="page-heading">
        <div>
          <h1>Таймер</h1>
          <p>Учитывай время своих занятий</p>
        </div>
      </div>

      <div className="timer-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            className={page === item.id ? "active" : ""}
            onClick={() => setPage(item.id)}
          >
            {item.title}
          </button>
        ))}
      </div>

      {/* TIMER */}

      {page === "timer" && (
        <div className="timer-layout">
          <div className="timer-main">
            <div className="timer-mode-switch">
              <button
                className={mode === "free" ? "selected" : ""}
                disabled={running || paused}
                onClick={() => {
                  reset();
                  setMode("free");
                }}
              >
                Свободный
              </button>

              <button
                className={mode === "pomodoro" ? "selected" : ""}
                disabled={running || paused}
                onClick={() => {
                  reset();
                  setMode("pomodoro");
                }}
              >
                Pomodoro
              </button>
            </div>

            <div className="timer-phase-label">
              {running
                ? "ВРЕМЯ ИДЁТ"
                : paused
                  ? "ТАЙМЕР НА ПАУЗЕ"
                  : "ГОТОВ К ЗАПУСКУ"}
            </div>

            <div className="timer-activity-select">
              {selectedActivity && (
                <ActivityBadge
                  color={selectedActivity.color || DEFAULT_ACTIVITY_COLOR}
                  icon={selectedActivity.icon || DEFAULT_ACTIVITY_ICON}
                  size={38}
                />
              )}

              <div className="activity-select-wrap">
                <select
                  value={selected}
                  disabled={running || paused}
                  onChange={event => setSelected(event.target.value)}
                >
                  <option value="">Выбери занятие</option>
                  {data.activities.map(activity => (
                    <option key={activity.id} value={activity.id}>
                      {activity.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {mode === "pomodoro" && (
              <div className="timer-duration-select">
                <span>Продолжительность:</span>

                <select
                  className="select-pill"
                  value={pomodoroMinutes}
                  disabled={running || paused}
                  onChange={event =>
                    setPomodoroMinutes(Number(event.target.value))
                  }
                >
                  {[15, 20, 25, 30, 45, 50, 60].map(value => (
                    <option key={value} value={value}>
                      {value} мин
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="timer-display">
              <div className="timer-progress">
                <div>
                  <strong>
                    {formatTime(
                      mode === "pomodoro"
                        ? Math.max(0, pomodoroMinutes * 60 - elapsed)
                        : elapsed
                    )}
                  </strong>
                  {mode === "pomodoro" && <small>ОСТАЛОСЬ</small>}
                  <div className="timer-controls">
              {!running ? (
                <button
                  className="primary-button"
                  disabled={!selected}
                  onClick={start}
                >
                  <Play size={15} />
                  {paused ? "Продолжить" : "Начать"}
                </button>
              ) : (
                <button className="secondary-button" onClick={pause}>
                  <Pause size={15} />
                  Пауза
                </button>
              )}

              <button
                className="secondary-button"
                disabled={!running && !paused}
                onClick={() => finish()}
              >
                Закончить
              </button>

              {(running || paused) && (
                <button
                  className="secondary-button danger-button"
                  onClick={() => {
                    if (window.confirm("Сбросить таймер без сохранения?")) {
                      reset();
                    }
                  }}
                >
                  <RotateCcw size={15} />
                  Сбросить
                </button>
              )}
                  </div>
                </div>
              </div>
            </div>

            <p className="timer-hint">
              {running
                ? "Не отвлекайся и продолжай заниматься"
                : paused
                  ? "Таймер остановлен. Можешь продолжить в любой момент"
                  : "Выбери занятие и запусти таймер"}
            </p>
          </div>

          <div className="timer-stat-grid timer-stat-grid-side">
            <div className="panel timer-stat">
              <small>ВСЕГО ВРЕМЕНИ</small>
              <strong>{formatTime(totalTime)}</strong>
            </div>

            <div className="panel timer-stat">
              <small>ЗАНЯТИЙ</small>
              <strong>{data.history.length}</strong>
            </div>

            <div className="panel timer-stat">
              <small>СРЕДНЕЕ ВРЕМЯ</small>
              <strong>{formatTime(average)}</strong>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVITIES */}

      {page === "activities" && (
        <div className="timer-section">
          <div className="panel timer-section-heading">
            <div>
              <h2>Мои занятия</h2>
              <p>Создавай и настраивай свои занятия</p>
            </div>

            <button
              className="primary-button"
              onClick={() => setShowCreate(value => !value)}
            >
              {showCreate ? "Закрыть" : "Создать занятие"}
            </button>
          </div>

          {showCreate && (
            <div className="panel timer-form">
              <div className="timer-form-heading">
                <h3>Новое занятие</h3>
              </div>

              <label className="timer-field">
                <span>Название занятия</span>
                <input
                  autoFocus
                  value={newTitle}
                  onChange={event => setNewTitle(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === "Escape") setShowCreate(false);
                  }}
                  placeholder="Например, Программирование"
                />
              </label>

              <ActivityAppearancePicker
                color={newColor}
                icon={newIcon}
                title={newTitle}
                onColorChange={setNewColor}
                onIconChange={setNewIcon}
              />

              <div className="timer-form-actions">
                <button
                  className="primary-button"
                  disabled={!newTitle.trim()}
                  onClick={addActivity}
                >
                  <Check size={15} />
                  Создать занятие
                </button>

                <button
                  className="secondary-button"
                  onClick={() => {
                    setShowCreate(false);
                    setNewTitle("");
                    setNewColor(DEFAULT_ACTIVITY_COLOR);
                    setNewIcon(DEFAULT_ACTIVITY_ICON);
                  }}
                >
                  Отмена
                </button>
              </div>
            </div>
          )}

          <div className="panel timer-statistics-panel">
            <div className="panel-heading">
               
              <h2>Список занятий</h2>
              <span className="extension-total">
                {data.activities.length}
              </span>
            </div>

            {data.activities.length === 0 && (
              <div className="empty-catalog">
                Занятий пока нет. Создай первое занятие.
              </div>
            )}

            {data.activities.map(activity => (
              <div className="activity-row" key={activity.id}>
                {editing === activity.id ? (
                  <div className="timer-edit-form">
                    <label className="timer-field">
                      <span>Название занятия</span>
                      <input
                        autoFocus
                        value={editTitle}
                        onChange={event => setEditTitle(event.target.value)}
                      />
                    </label>

                    <ActivityAppearancePicker
                      color={editColor}
                      icon={editIcon}
                      title={newTitle}
                      onColorChange={setEditColor}
                      onIconChange={setEditIcon}
                    />

                    <div className="timer-form-actions">
                      <button
                        className="primary-button"
                        disabled={!editTitle.trim()}
                        onClick={() => saveActivity(activity.id)}
                      >
                        <Check size={15} />
                        Сохранить
                      </button>

                      <button
                        className="secondary-button"
                        onClick={() => setEditing(null)}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <ActivityBadge
                      color={activity.color || DEFAULT_ACTIVITY_COLOR}
                      icon={activity.icon || DEFAULT_ACTIVITY_ICON}
                    />

                    <div className="timer-activity-info">
                      <strong>{activity.title}</strong>
                    </div>

                    <div className="timer-row-actions">
                      <button
                        className="secondary-button timer-icon-button"
                        title="Редактировать"
                        disabled={running || paused}
                        onClick={() => {
                          setEditing(activity.id);
                          setEditTitle(activity.title);
                          setEditColor(activity.color || DEFAULT_ACTIVITY_COLOR);
                          setEditIcon(activity.icon || DEFAULT_ACTIVITY_ICON);
                        }}
                      >
                        <EditIcon size={15} />
                      </button>

                      <button
                        className="secondary-button danger-button timer-icon-button"
                        title="Удалить"
                        disabled={running || paused}
                        onClick={() => {
                          if (window.confirm(
                            `Удалить занятие «${activity.title}»?`
                          )) {
                            deleteActivity(activity.id);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STATISTICS */}

      {page === "statistics" && (
        <div className="timer-section">
          <div className="panel timer-statistics-panel">
            <div className="panel-heading">
              <h2>Общая статистика</h2>
            </div>

            <div className="timer-stat-grid">
              <div className="timer-stat">
                <small>ВСЕГО ВРЕМЕНИ</small>
                <strong>{formatTime(totalTime)}</strong>
              </div>

              <div className="timer-stat">
                <small>ВСЕГО ЗАНЯТИЙ</small>
                <strong>{data.history.length}</strong>
              </div>

              <div className="timer-stat">
                <small>СРЕДНЯЯ ДЛИТЕЛЬНОСТЬ</small>
                <strong>{formatTime(average)}</strong>
              </div>
            </div>
          </div>

          <div className="panel timer-statistics-panel">
            <div className="panel-heading"><h2>Активность за последние 7 дней</h2></div>
            <div className="timer-week-chart">{weeklyTotals.map((item,index)=><div className="timer-week-chart-column" key={`${item.label}-${index}`}><div className="timer-week-chart-track"><i style={{height:`${Math.max(3, item.seconds / weeklyMax * 100)}%`}} /></div><b>{item.label}</b><small>{item.seconds ? formatTime(item.seconds) : "—"}</small></div>)}</div>
          </div>

          <div className="panel timer-statistics-panel">
            <div className="panel-heading">
              <h2>По занятиям</h2>
            </div>

            {data.activities.map(activity => {
              const sessions = data.history.filter(
                item => item.activityId === activity.id
              );

              const duration = sessions.reduce(
                (sum, item) => sum + item.duration,
                0
              );

              return (
                <div className="activity-row" key={activity.id}>
                  <ActivityBadge
                    color={activity.color || DEFAULT_ACTIVITY_COLOR}
                    icon={activity.icon || DEFAULT_ACTIVITY_ICON}
                  />

                  <div className="timer-activity-info">
                    <strong>{activity.title}</strong>
                    <small>Занятий: {sessions.length}</small>
                  </div>

                  <strong
                    className="timer-activity-duration"
                    style={{
                      color: activity.color || DEFAULT_ACTIVITY_COLOR
                    }}
                  >
                    {formatTime(duration)}
                  </strong>
                </div>
              );
            })}

            {data.activities.length === 0 && (
              <div className="empty-catalog">
                Нет данных для статистики
              </div>
            )}
          </div>
        </div>
      )}

      {/* HISTORY */}

      {page === "history" && (
        <div className="panel timer-history">
          <div className="panel-heading timer-history-heading">
            <h2>История занятий</h2>

            <select
              className="select-pill"
              value={historyFilter}
              onChange={event => setHistoryFilter(event.target.value)}
            >
              <option value="">Все занятия</option>
              {data.activities.map(activity => (
                <option key={activity.id} value={activity.id}>
                  {activity.title}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length === 0 && (
            <div className="empty-catalog">
              История пока пуста
            </div>
          )}

          {filteredHistory.map(session => (
            <div className="history-row" key={session.id}>
              <ActivityBadge
                color={session.activityColor || DEFAULT_ACTIVITY_COLOR}
                icon={session.activityIcon || DEFAULT_ACTIVITY_ICON}
              />

              <div>
                <b>{session.activityTitle}</b>
                <small>{formatDate(session.finishedAt)}</small>
              </div>

              <strong>{formatTime(session.duration)}</strong>

              <button
                className="secondary-button danger-button timer-icon-button"
                title="Удалить запись"
                onClick={() => {
                  if (window.confirm("Удалить запись из истории?")) {
                    deleteSession(session.id);
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
