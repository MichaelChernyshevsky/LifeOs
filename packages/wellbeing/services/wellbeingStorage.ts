
import { DEFAULT_WELLBEING_DATA, type WellbeingData, type WaterEntry, type SleepEntry, type WeightEntry, type CalendarEvent } from "../data";
const STORAGE_KEY = "lifeos:wellbeing:data:v1";
export const WELLBEING_UPDATED_EVENT = "lifeos:wellbeing-updated";
const clone = (): WellbeingData => JSON.parse(JSON.stringify(DEFAULT_WELLBEING_DATA));
function normalize(value: unknown): WellbeingData {
  if (!value || typeof value !== "object") return clone();
  const v = value as Partial<WellbeingData>;
  const defaults = clone();
  return {
    settings: { ...defaults.settings, ...(v.settings || {}) },
    water: Array.isArray(v.water) ? v.water : [],
    sleep: Array.isArray(v.sleep) ? v.sleep : [],
    weight: Array.isArray(v.weight) ? v.weight : [],
    events: Array.isArray(v.events) ? v.events : []
  };
}
export function getWellbeingData(): WellbeingData {
  try { const raw=localStorage.getItem(STORAGE_KEY); return raw ? normalize(JSON.parse(raw)) : clone(); }
  catch { return clone(); }
}
export function saveWellbeingData(data: WellbeingData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(normalize(data)));
  window.dispatchEvent(new CustomEvent(WELLBEING_UPDATED_EVENT));
}
export function updateSettings(settings: Partial<WellbeingData["settings"]>): void {
  const data=getWellbeingData(); data.settings={...data.settings,...settings}; saveWellbeingData(data);
}
function upsert<T extends {id:string}>(list:T[], item:T):T[] {
  const i=list.findIndex(x=>x.id===item.id); if(i<0)return [item,...list]; const next=[...list]; next[i]=item; return next;
}
export function addWater(amount:number,date=today()):void {
  if(!Number.isFinite(amount)||amount<=0) return;
  const d=getWellbeingData(); d.water=upsert(d.water,{id:uid(),date,amount,createdAt:Date.now()}); saveWellbeingData(d);
  addEvent({date,type:"water",source:"wellbeing"});
}
export function deleteWater(id:string):void { const d=getWellbeingData();d.water=d.water.filter(x=>x.id!==id);saveWellbeingData(d); }
export function saveSleep(entry:SleepEntry):void { const d=getWellbeingData();d.sleep=upsert(d.sleep,entry);saveWellbeingData(d);addEvent({date:entry.date,type:"sleep",source:"wellbeing"}); }
export function deleteSleep(id:string):void { const d=getWellbeingData();d.sleep=d.sleep.filter(x=>x.id!==id);saveWellbeingData(d); }
export function saveWeight(entry:WeightEntry):void { const d=getWellbeingData();d.weight=upsert(d.weight,entry);saveWellbeingData(d);addEvent({date:entry.date,type:"weight",source:"wellbeing"}); }
export function deleteWeight(id:string):void { const d=getWellbeingData();d.weight=d.weight.filter(x=>x.id!==id);saveWellbeingData(d); }
export function addEvent(event:Omit<CalendarEvent,"id"|"createdAt"> & Partial<Pick<CalendarEvent,"id"|"createdAt">>):void {
 const d=getWellbeingData(); d.events=upsert(d.events,{...event,id:event.id||uid(),createdAt:event.createdAt||Date.now()});saveWellbeingData(d);
}
export function deleteEvent(id:string):void { const d=getWellbeingData();d.events=d.events.filter(x=>x.id!==id);saveWellbeingData(d); }
export function exportWellbeingData():WellbeingData{return getWellbeingData();}
export function importWellbeingData(value:unknown):void { saveWellbeingData(normalize(value)); }
export function resetWellbeingData():void { saveWellbeingData(clone()); }
export function today():string { const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
export function uid():string { return `${Date.now()}-${Math.random().toString(36).slice(2,9)}`; }
