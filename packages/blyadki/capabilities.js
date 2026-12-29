const KEY = "lifeos.blyadki.data";
const empty = () => ({ partners: [], parties: [] });
function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const value = JSON.parse(raw);
    return {
      partners: Array.isArray(value.partners) ? value.partners : [],
      parties: Array.isArray(value.parties) ? value.parties : []
    };
  } catch { return empty(); }
}
function write(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event("lifeos:blyadki-updated"));
}
export async function exportData() {
  return { data: read(), settings: null, styles: null };
}
export async function importData(backup) {
  if (!backup || typeof backup !== "object") throw new Error("Некорректная резервная копия Блядки");
  const payload = backup.data && typeof backup.data === "object" ? backup.data : backup;
  if (!Array.isArray(payload.partners) || !Array.isArray(payload.parties)) {
    throw new Error("В резервной копии Блядки отсутствуют записи партнёров или пьянок");
  }
  write({ partners: payload.partners, parties: payload.parties });
}
export async function clearData() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("lifeos:blyadki-updated"));
}
