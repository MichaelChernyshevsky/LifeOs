const STORAGE_KEY = "lifeos.blyadki.data";

export function readBlyadkiStorage(): unknown | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeBlyadkiStorage(value: unknown): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function clearBlyadkiStorage(): void {
  localStorage.removeItem(STORAGE_KEY);
}
