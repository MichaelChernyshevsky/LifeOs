
export type WellbeingEventType = "sport" | "weight" | "sickness" | "sex" | "water" | "sleep" | "note";
export type WaterEntry = { id: string; date: string; amount: number; createdAt: number };
export type SleepEntry = { id: string; date: string; bedtime: string; wakeTime: string; durationMinutes: number; note?: string; createdAt: number };
export type WeightEntry = { id: string; date: string; weight: number; note?: string; createdAt: number };
export type CalendarEvent = { id: string; date: string; type: WellbeingEventType; title?: string; note?: string; source?: string; createdAt: number };
export type WellbeingData = {
  settings: { waterGoal: number; glassSize: number; weightUnit: "kg" | "lb" };
  water: WaterEntry[];
  sleep: SleepEntry[];
  weight: WeightEntry[];
  events: CalendarEvent[];
};
export const DEFAULT_WELLBEING_DATA: WellbeingData = {
  settings: { waterGoal: 2000, glassSize: 250, weightUnit: "kg" },
  water: [], sleep: [], weight: [], events: []
};
export const EVENT_META: Record<WellbeingEventType,{icon:string;label:string}> = {
  sport:{icon:"activity",label:"Спорт"}, weight:{icon:"scale",label:"Вес"},
  sickness:{icon:"thermometer",label:"Болезнь"}, sex:{icon:"heart",label:"Секс"},
  water:{icon:"droplet",label:"Вода"}, sleep:{icon:"moon",label:"Сон"}, note:{icon:"notebook",label:"Заметка"}
};
