export type OdometerEntry = { id: string; date: string; mileage: number; note: string; createdAt: number };
export type MaintenanceEntry = { id: string; date: string; mileage: number; title: string; description: string; nextServiceMileage: number | null; cost: number | null; createdAt: number };
export type Vehicle = { id: string; title: string; plate: string; sts: string; makeModel: string; year: string; createdAt: number; odometer: OdometerEntry[]; maintenance: MaintenanceEntry[] };
export type FinesApiSettings = { country: string; provider: string; endpoint: string; apiKey: string };
export type TransportData = { vehicles: Vehicle[]; finesApi: FinesApiSettings };
const DEFAULT_FINES_API: FinesApiSettings = { country: "", provider: "", endpoint: "", apiKey: "" };
const KEY = "lifeos:transport:data:v1";
export const UPDATED_EVENT = "lifeos:transport-updated";
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const newId = uid;
export function getData(): TransportData {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<TransportData> | null;
    return { vehicles: Array.isArray(parsed?.vehicles) ? parsed!.vehicles.map(vehicle => ({ ...vehicle, sts: vehicle.sts || "", makeModel: vehicle.makeModel || "", year: vehicle.year || "", odometer: Array.isArray(vehicle.odometer) ? vehicle.odometer : [], maintenance: Array.isArray(vehicle.maintenance) ? vehicle.maintenance : [] })) : [], finesApi: { ...DEFAULT_FINES_API, ...(parsed as any)?.finesApi } };
  } catch { return { vehicles: [], finesApi: { ...DEFAULT_FINES_API } }; }
}
export function saveData(data: TransportData) { localStorage.setItem(KEY, JSON.stringify(data)); window.dispatchEvent(new Event(UPDATED_EVENT)); }
export function exportData() { const data = getData(); return { data: { ...data, finesApi: { ...data.finesApi, apiKey: "" } }, settings: null, styles: null }; }
export function importData(value: unknown) { if (!value || typeof value !== "object") throw new Error("Некорректная резервная копия транспорта."); const envelope = value as {data?:unknown}; const data = (envelope.data && typeof envelope.data === "object" ? envelope.data : value) as Partial<TransportData>; if (!Array.isArray(data.vehicles)) throw new Error("В резервной копии отсутствует список транспорта."); saveData({ ...getData(), vehicles: data.vehicles as Vehicle[] }); }
export function clearData() { localStorage.removeItem(KEY); window.dispatchEvent(new Event(UPDATED_EVENT)); }
export function currentMileage(vehicle: Vehicle): number { const latest = vehicle.odometer.slice().sort((a,b) => b.date.localeCompare(a.date) || b.createdAt-a.createdAt)[0]; return latest ? Math.max(0, Number(latest.mileage) || 0) : 0; }
export function nextService(vehicle: Vehicle): number | null { const latest = vehicle.maintenance.slice().sort((a,b) => b.date.localeCompare(a.date) || b.mileage-a.mileage)[0]; return latest && typeof latest.nextServiceMileage === "number" && latest.nextServiceMileage > 0 ? latest.nextServiceMileage : null; }
