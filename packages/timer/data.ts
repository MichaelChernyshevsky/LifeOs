
export interface TimerActivity {
  id: string;
  title: string;
  color: string;
  icon: string;
  createdAt: number;
}

export interface TimerSession {
  id: string;
  activityId: string;
  activityTitle: string;
  activityColor: string;
  activityIcon: string;
  duration: number;
  startedAt: number;
  finishedAt: number;
}

export interface TimerData {
  activities: TimerActivity[];
  history: TimerSession[];
}

const STORAGE_KEY = "lifeos.timer.data";

export const DEFAULT_ACTIVITY_COLOR = "#3B82F6";
export const DEFAULT_ACTIVITY_ICON = "target";

const emptyData = (): TimerData => ({
  activities: [],
  history: []
});

function normalizeActivity(activity: Partial<TimerActivity>): TimerActivity {
  return {
    id: activity.id || crypto.randomUUID(),
    title: activity.title || "Без названия",
    color: activity.color || DEFAULT_ACTIVITY_COLOR,
    icon: activity.icon || DEFAULT_ACTIVITY_ICON,
    createdAt: activity.createdAt || Date.now()
  };
}

function normalizeSession(
  session: Partial<TimerSession>
): TimerSession {
  return {
    id: session.id || crypto.randomUUID(),
    activityId: session.activityId || "",
    activityTitle: session.activityTitle || "Без названия",
    activityColor: session.activityColor || DEFAULT_ACTIVITY_COLOR,
    activityIcon: session.activityIcon || DEFAULT_ACTIVITY_ICON,
    duration: Math.max(0, Number(session.duration) || 0),
    startedAt: Number(session.startedAt) || Date.now(),
    finishedAt: Number(session.finishedAt) || Date.now()
  };
}

export function getData(): TimerData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return emptyData();

    const parsed = JSON.parse(raw);

    const data: TimerData = {
      activities: Array.isArray(parsed.activities)
        ? parsed.activities.map(normalizeActivity)
        : [],
      history: Array.isArray(parsed.history)
        ? parsed.history.map(normalizeSession)
        : []
    };

    return data;
  } catch {
    return emptyData();
  }
}

export function saveData(data: TimerData): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      activities: data.activities.map(normalizeActivity),
      history: data.history.map(normalizeSession)
    })
  );
}
