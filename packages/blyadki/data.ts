export type PartnerPeriod = {
  id: string;
  month: number;
  year: number;
  count: number;
  note: string;
  createdAt: number;
  updatedAt: number;
};

export type PartyRecord = {
  id: string;
  date: string;
  note: string;
  createdAt: number;
  updatedAt: number;
};

export interface BlyadkiData {
  partners: PartnerPeriod[];
  parties: PartyRecord[];
}

import { readBlyadkiStorage, writeBlyadkiStorage, clearBlyadkiStorage } from "./services/blyadkiStorage";
const emptyData = (): BlyadkiData => ({ partners: [], parties: [] });
const uid = () => crypto.randomUUID();

function normalizePartner(value: Partial<PartnerPeriod>): PartnerPeriod {
  const now = Date.now();
  return {
    id: value.id || uid(),
    month: Math.min(12, Math.max(1, Math.trunc(Number(value.month) || 1))),
    year: Math.max(1900, Math.trunc(Number(value.year) || new Date().getFullYear())),
    count: Math.max(0, Math.trunc(Number(value.count) || 0)),
    note: typeof value.note === "string" ? value.note : "",
    createdAt: Number(value.createdAt) || now,
    updatedAt: Number(value.updatedAt) || now
  };
}

function normalizeParty(value: Partial<PartyRecord>): PartyRecord {
  const now = Date.now();
  const date = typeof value.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.date)
    ? value.date : new Date().toISOString().slice(0, 10);
  return {
    id: value.id || uid(), date,
    note: typeof value.note === "string" ? value.note : "",
    createdAt: Number(value.createdAt) || now,
    updatedAt: Number(value.updatedAt) || now
  };
}

export function getData(): BlyadkiData {
  try {
    const value = readBlyadkiStorage();
    if (!value || typeof value !== "object") return emptyData();
    const parsed = value as { partners?: unknown; parties?: unknown };
    return {
      partners: Array.isArray(parsed.partners) ? parsed.partners.map((x) => normalizePartner(x as Partial<PartnerPeriod>)) : [],
      parties: Array.isArray(parsed.parties) ? parsed.parties.map((x) => normalizeParty(x as Partial<PartyRecord>)) : []
    };
  } catch { return emptyData(); }
}

export function saveData(data: BlyadkiData): void {
  const normalized: BlyadkiData = {
    partners: data.partners.map(normalizePartner),
    parties: data.parties.map(normalizeParty)
  };
  writeBlyadkiStorage(normalized);
  window.dispatchEvent(new Event("lifeos:blyadki-updated"));
}

export async function exportData(): Promise<{ data: BlyadkiData; settings: null; styles: null }> {
  return { data: getData(), settings: null, styles: null };
}

export async function importData(backup: unknown): Promise<void> {
  if (!backup || typeof backup !== "object") throw new Error("Некорректная резервная копия Блядки");
  const value = backup as { data?: unknown; partners?: unknown; parties?: unknown; version?: number };
  // Accept both the LifeOS capability envelope and the initial package backup shape.
  const payload = value.data && typeof value.data === "object" ? value.data as Record<string, unknown> : value;
  if (!Array.isArray(payload.partners) || !Array.isArray(payload.parties)) {
    throw new Error("В резервной копии Блядки отсутствуют записи партнёров или пьянок");
  }
  const next = {
    partners: payload.partners.map((x) => normalizePartner(x as Partial<PartnerPeriod>)),
    parties: payload.parties.map((x) => normalizeParty(x as Partial<PartyRecord>))
  };
  saveData(next);
}

export async function clearData(): Promise<void> {
  clearBlyadkiStorage();
  window.dispatchEvent(new Event("lifeos:blyadki-updated"));
}
