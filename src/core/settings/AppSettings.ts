export type DarkStyle = "graphite" | "midnight" | "ocean" | "forest" | "wine";
export type AppSettings = { theme: "light" | "dark"; darkStyle: DarkStyle; fontScale: number; accentColor: string; sidebarCollapsed: boolean; updatedAt: number };
const KEY = "lifeos:app-settings";
const DEFAULTS: AppSettings = { theme: "dark", darkStyle: "graphite", fontScale: 1, accentColor: "#ff7a1a", sidebarCollapsed: false, updatedAt: Date.now() };
export class AppSettingsStore {
  static load(): AppSettings { try { const value = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<AppSettings> | null; return { ...DEFAULTS, ...(value || {}), darkStyle: (["graphite","midnight","ocean","forest","wine"].includes(String(value?.darkStyle)) ? value?.darkStyle : DEFAULTS.darkStyle) as DarkStyle, fontScale: Math.min(1.3, Math.max(.8, Number(value?.fontScale) || 1)) }; } catch { return { ...DEFAULTS }; } }
  static save(patch: Partial<AppSettings>): AppSettings { const next = { ...this.load(), ...patch, updatedAt: Date.now() }; localStorage.setItem(KEY, JSON.stringify(next)); window.dispatchEvent(new CustomEvent("lifeos:settings-updated", { detail: next })); return next; }
  static export(): AppSettings { return this.load(); }
  static import(value: unknown): AppSettings { if (!value || typeof value !== "object") throw new Error("Некорректные настройки приложения."); return this.save(value as Partial<AppSettings>); }
  static reset(): AppSettings { localStorage.removeItem(KEY); return this.load(); }
}
