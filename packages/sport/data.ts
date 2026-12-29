export type SportActivityType = { id: string; title: string; icon: string; color: string; createdAt: number; isCustom?: boolean };
export type SportWorkoutType = { id: string; title: string; icon: string; color: string; createdAt: number; isCustom?: boolean };
export type SportWorkout = {
  id: string;
  title: string;
  activityTypeId: string;
  activityTypeTitle: string;
  workoutTypeId: string;
  workoutTypeTitle: string;
  date: number;
  duration: number;
  distance: number;
  notes: string;
  createdAt: number;
  updatedAt: number;
};
export interface SportData {
  workouts: SportWorkout[];
  activityTypes: SportActivityType[];
  workoutTypes: SportWorkoutType[];
}
export interface SportBackupData extends SportData { version: 1 }

const STORAGE_KEY = "lifeos.sport.data";
export const DEFAULT_ACTIVITY_TYPES: SportActivityType[] = [
  { id: "running", title: "Бег", icon: "🏃", color: "#22C55E", createdAt: 0 },
  { id: "cycling", title: "Велосипед", icon: "🚴", color: "#3B82F6", createdAt: 0 },
  { id: "rowing", title: "Гребля", icon: "🚣", color: "#06B6D4", createdAt: 0 },
  { id: "walking", title: "Ходьба", icon: "🚶", color: "#F59E0B", createdAt: 0 },
  { id: "swimming", title: "Плавание", icon: "🏊", color: "#8B5CF6", createdAt: 0 }
];
export const DEFAULT_WORKOUT_TYPES: SportWorkoutType[] = [
  { id: "strength", title: "Силовая", icon: "💪", color: "#EF4444", createdAt: 0 },
  { id: "pilates", title: "Пилатес", icon: "🧘", color: "#A855F7", createdAt: 0 },
  { id: "cardio", title: "Кардио", icon: "❤️", color: "#F97316", createdAt: 0 },
  { id: "stretching", title: "Растяжка", icon: "🤸", color: "#14B8A6", createdAt: 0 }
];
const emptyData = (): SportData => ({
  workouts: [],
  activityTypes: DEFAULT_ACTIVITY_TYPES,
  workoutTypes: DEFAULT_WORKOUT_TYPES
});
const normalizeActivity = (x: Partial<SportActivityType>): SportActivityType => ({
  id: x.id || crypto.randomUUID(), title: x.title || "Активность",
  icon: x.icon || "🏅", color: x.color || "#3B82F6",
  createdAt: Number(x.createdAt) || Date.now(), isCustom: Boolean(x.isCustom)
});
const normalizeWorkoutType = (x: Partial<SportWorkoutType>): SportWorkoutType => ({
  id: x.id || crypto.randomUUID(), title: x.title || "Тренировка",
  icon: x.icon || "🏋️", color: x.color || "#8B5CF6",
  createdAt: Number(x.createdAt) || Date.now(), isCustom: Boolean(x.isCustom)
});
const normalizeWorkout = (x: Partial<SportWorkout>): SportWorkout => ({
  id: x.id || crypto.randomUUID(), title: x.title || "",
  activityTypeId: x.activityTypeId || "", activityTypeTitle: x.activityTypeTitle || "Активность",
  workoutTypeId: x.workoutTypeId || "", workoutTypeTitle: x.workoutTypeTitle || "Тренировка",
  date: Number(x.date) || Date.now(), duration: Math.max(0, Number(x.duration) || 0),
  distance: Math.max(0, Number(x.distance) || 0), notes: x.notes || "",
  createdAt: Number(x.createdAt) || Date.now(), updatedAt: Number(x.updatedAt) || Date.now()
});
export function getData(): SportData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const p = JSON.parse(raw);
    return {
      workouts: Array.isArray(p.workouts) ? p.workouts.map(normalizeWorkout) : [],
      activityTypes: Array.isArray(p.activityTypes) ? p.activityTypes.map(normalizeActivity) : DEFAULT_ACTIVITY_TYPES,
      workoutTypes: Array.isArray(p.workoutTypes) ? p.workoutTypes.map(normalizeWorkoutType) : DEFAULT_WORKOUT_TYPES
    };
  } catch { return emptyData(); }
}
export function saveData(data: SportData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    workouts: data.workouts.map(normalizeWorkout),
    activityTypes: data.activityTypes.map(normalizeActivity),
    workoutTypes: data.workoutTypes.map(normalizeWorkoutType)
  }));
  window.dispatchEvent(new Event("lifeos:sport-updated"));
}
export async function exportData(): Promise<SportBackupData> {
  const data = getData();
  return { version: 1, ...data };
}
export async function importData(backup: SportBackupData): Promise<void> {
  if (!backup || backup.version !== 1 || !Array.isArray(backup.workouts) ||
      !Array.isArray(backup.activityTypes) || !Array.isArray(backup.workoutTypes)) {
    throw new Error("Некорректный архив Sport");
  }
  saveData({
    workouts: backup.workouts.map(normalizeWorkout),
    activityTypes: backup.activityTypes.map(normalizeActivity),
    workoutTypes: backup.workoutTypes.map(normalizeWorkoutType)
  });
}
export async function clearData(): Promise<void> {
  localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event("lifeos:sport-updated"));
}
