export type TimerMode = "pomodoro" | "activity";
export type TimerSession = {
  id: string;
  mode: TimerMode;
  activityId?: string;
  activityName?: string;
  startedAt: string;
  finishedAt: string;
  plannedDuration: number;
  actualDuration: number;
  status: "completed" | "interrupted";
};
export type TimerActivity = { id: string; name: string; color: string; isArchived: boolean };
export type PomodoroSettings = { workDuration: number; shortBreakDuration: number; longBreakDuration: number; sessionsBeforeLongBreak: number; autoStartBreaks: boolean; autoStartWork: boolean };

const SESSIONS_KEY = "lifeos:timer:sessions";
const ACTIVITIES_KEY = "lifeos:timer:activities";
const SETTINGS_KEY = "lifeos:timer:pomodoro-settings";
export const defaultActivities: TimerActivity[] = [
  { id: "work", name: "Работа", color: "#718cff", isArchived: false },
  { id: "study", name: "Обучение", color: "#9b7aff", isArchived: false },
  { id: "reading", name: "Чтение", color: "#35bf91", isArchived: false },
];
export const defaultPomodoroSettings: PomodoroSettings = { workDuration: 25, shortBreakDuration: 5, longBreakDuration: 15, sessionsBeforeLongBreak: 4, autoStartBreaks: false, autoStartWork: false };
function read<T>(key: string, fallback: T): T { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; } }
export function getTimerSessions(): TimerSession[] { return read(SESSIONS_KEY, []); }
export function saveTimerSession(session: TimerSession) { const sessions = getTimerSessions(); localStorage.setItem(SESSIONS_KEY, JSON.stringify([session, ...sessions])); window.dispatchEvent(new Event("lifeos:timer-updated")); }
export function getTimerActivities(): TimerActivity[] { return read(ACTIVITIES_KEY, defaultActivities); }
export function saveTimerActivities(activities: TimerActivity[]) { localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities)); }
export function getPomodoroSettings(): PomodoroSettings { return read(SETTINGS_KEY, defaultPomodoroSettings); }
export function savePomodoroSettings(settings: PomodoroSettings) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
