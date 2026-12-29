import { clearData as clearTransportData, getData, importData as importTransportData } from "./data";
export async function exportData() { return { data: getData(), settings: null, styles: null }; }
export async function importData(value: unknown) { await importTransportData(value); }
export async function clearData() { await clearTransportData(); }
