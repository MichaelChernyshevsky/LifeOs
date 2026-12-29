export type TaskRepeat = "daily" | "weekly" | "monthly" | "yearly";
export type TaskDayPart = "morning" | "day" | "evening" | "anytime";
export type TaskType = { id: string; name: string; color: string; icon: string };
export type TaskStatus = "anytime" | "someday" | "completed";
export type TaskChecklistItem = { id: string; title: string; done: boolean };
export type LifeTask = {
  id: string;
  title: string;
  notes: string;
  status: TaskStatus;
  projectId: string | null;
  areaId: string | null;
  tags: string[];
  priority: 0 | 1 | 2 | 3;
  dayPart: TaskDayPart;
  repeatCount: number;
  repeatPerDay: number;
  repeatTimes: TaskDayPart[];
  repeatDays: number[];
  repeatEndDate: string | null;
  taskTypeId: string | null;
  habit?: boolean;
  habitId?: string | null;
  habitCompletedDates?: string[];
  scheduledDate: string | null;
  deadline: string | null;
  reminderAt: string | null;
  repeat: TaskRepeat | null;
  checklist: TaskChecklistItem[];
  createdAt: number;
  updatedAt: number;
  completedAt: number | null;
};
export type TaskProject = { id: string; title: string; areaId: string | null; notes: string; createdAt: number; completedAt: number | null };
export type TaskArea = { id: string; title: string; color: string; createdAt: number };
export type TasksData = { tasks: LifeTask[]; projects: TaskProject[]; areas: TaskArea[]; taskTypes: TaskType[] };
const KEY = "lifeos:tasks:data";
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const emptyData = (): TasksData => ({ tasks: [], projects: [], areas: [], taskTypes: [] });
export function getTasksData(): TasksData {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<TasksData> | null;
    if (!value || typeof value !== "object") return emptyData();
    return {
      tasks: (Array.isArray(value.tasks) ? value.tasks : []).map((task: any) => ({
        ...task,
        status: task.status === "inbox" || (task.habit === true && task.status === "completed") ? "anytime" : task.status || "anytime",
        dayPart: task.dayPart || "anytime",
        repeatCount: Number.isFinite(task.repeatCount) ? task.repeatCount : 1,
        repeatPerDay: Number.isFinite(task.repeatPerDay) ? task.repeatPerDay : 1,
        repeatTimes: Array.isArray(task.repeatTimes) && task.repeatTimes.length ? task.repeatTimes : ["anytime"],
        repeatDays: Array.isArray(task.repeatDays) ? task.repeatDays : [],
        repeatEndDate: task.repeatEndDate || null,
        taskTypeId: task.taskTypeId || null,
        habit: task.habit === true,
        habitId: task.habitId || null,
        habitCompletedDates: Array.isArray(task.habitCompletedDates) ? task.habitCompletedDates : (task.habit === true && task.completedAt ? [new Date(task.completedAt).toISOString().slice(0,10)] : []),
      })),
      projects: Array.isArray(value.projects) ? value.projects : [],
      areas: Array.isArray(value.areas) ? value.areas : [],
      taskTypes: Array.isArray(value.taskTypes) ? value.taskTypes : [],
    };
  } catch { return emptyData(); }
}
export function saveTasksData(data: TasksData) { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event("lifeos:tasks-updated")); }
export function createTask(title: string, patch: Partial<LifeTask> = {}): LifeTask {
  const now = Date.now();
  return { id: uid(), title: title.trim(), notes: "", status: "anytime", projectId: null, areaId: null, tags: [], priority: 0, dayPart: "anytime", repeatCount: 1, repeatPerDay: 1, repeatTimes: ["anytime"], repeatDays: [], repeatEndDate: null, taskTypeId: null, habit: false, habitId: null, habitCompletedDates: [], scheduledDate: null, deadline: null, reminderAt: null, repeat: null, checklist: [], createdAt: now, updatedAt: now, completedAt: null, ...patch };
}
export function exportData() { return { data: getTasksData(), settings: null, styles: null }; }
export function importData(value: unknown) {
  if (!value || typeof value !== "object") throw new Error("Некорректная резервная копия задач.");
  const envelope = value as { data?: unknown };
  const data = (envelope.data && typeof envelope.data === "object" ? envelope.data : value) as Partial<TasksData>;
  if (!Array.isArray(data.tasks) || !Array.isArray(data.projects) || !Array.isArray(data.areas)) throw new Error("В резервной копии задач отсутствуют необходимые данные.");
  saveTasksData({ tasks: data.tasks, projects: data.projects, areas: data.areas, taskTypes: Array.isArray(data.taskTypes) ? data.taskTypes : [] });
}
export function clearData() { localStorage.removeItem(KEY); window.dispatchEvent(new Event("lifeos:tasks-updated")); }
