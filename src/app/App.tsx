import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Extension } from "./Extension";
import { Workspace } from "./Workspace";
import { Sidebar } from "./Sidebar";
import { developmentExtensions } from "../core/extensions/developmentRegistry";
import {
  listInstalledPackages,
  uninstallExtension as removeStoredExtension,
} from "../core/extensions/installedPackages";

import { AppSettingsStore } from "../core/settings/AppSettings";
import { getCoreStyle } from "../core/styles/Layout";
import { GlobalSearch } from "./screens/GlobalSearch";
import { resetPackage } from "../core/backup/Reset/ResetPackage";
type Theme = "light" | "dark";

const DISABLED_DEVELOPMENT_PACKAGES_KEY = "lifeos:disabled-development-packages";
const EXTENSION_SOURCE_PREFERENCES_KEY = "lifeos:extension-source-preferences";
const INACTIVE_EXTENSIONS_KEY = "lifeos:inactive-extensions";

type ExtensionSource = "development" | "zip";
function getExtensionSourcePreferences(): Record<string, ExtensionSource> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(EXTENSION_SOURCE_PREFERENCES_KEY) || "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const preferences: Record<string, ExtensionSource> = {};
    for (const [id, source] of Object.entries(value as Record<string, unknown>)) {
      if (source === "development" || source === "zip") preferences[id] = source;
    }
    return preferences;
  } catch { return {}; }
}
function saveExtensionSourcePreference(id: string, source: ExtensionSource) {
  const preferences = getExtensionSourcePreferences();
  preferences[id] = source;
  localStorage.setItem(EXTENSION_SOURCE_PREFERENCES_KEY, JSON.stringify(preferences));
}

function getInactiveExtensions(): string[] {
  try { const value: unknown = JSON.parse(localStorage.getItem(INACTIVE_EXTENSIONS_KEY) || "[]"); return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []; }
  catch { return []; }
}
function saveInactiveExtensions(ids: string[]) { localStorage.setItem(INACTIVE_EXTENSIONS_KEY, JSON.stringify(ids)); }

function getDisabledDevelopmentPackages(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(DISABLED_DEVELOPMENT_PACKAGES_KEY) || "[]");
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

const initialExtensions: Extension[] = [
  ...developmentExtensions.map(({ manifest }) => ({
    id: manifest.id,
    name: manifest.name,
    description: manifest.description || "Расширение LifeOS.",
    icon: manifest.icon || "✦",
    color: manifest.color || "purple",
    installed: manifest.preinstalled !== false,
    preinstalled: manifest.preinstalled === true,
    secret: manifest.secret === true,
    pageLayout: manifest.pageLayout,
    source: "development" as const,
    hasDevelopment: true,
    hasZip: false,
    version: manifest.version,
    developmentVersion: manifest.version,
  })),
];

export function App() {
  const [appSettings, setAppSettings] = useState(() => AppSettingsStore.load());
  const theme = appSettings.theme;
  const setDarkStyle = (value: import("../core/settings/AppSettings").DarkStyle) => setAppSettings(AppSettingsStore.save({ darkStyle: value }));
  const setTheme = (value: Theme) => setAppSettings(AppSettingsStore.save({ theme: value }));
  const setFontScale = (value: number) => setAppSettings(AppSettingsStore.save({ fontScale: value }));
  const setSidebarCollapsed = (value: boolean) => setAppSettings(AppSettingsStore.save({ sidebarCollapsed: value }));
  const [active, setActive] = useState("Главная");
  const [searchOpen, setSearchOpen] = useState(false);
  const [booting, setBooting] = useState(true);
  const activeSectionRef = useRef("Главная");
  const navigate = (section: string) => { activeSectionRef.current = section; setActive(section); };
  const [extensions, setExtensions] = useState<Extension[]>(() => {
    const disabled = new Set(getDisabledDevelopmentPackages());
    const inactive = new Set(getInactiveExtensions());
    return initialExtensions.map((extension) => (inactive.has(extension.id) || disabled.has(extension.id))
      ? { ...extension, installed: false }
      : extension);
  });
  useEffect(() => { const update = () => setAppSettings(AppSettingsStore.load()); window.addEventListener("lifeos:settings-updated", update); return () => window.removeEventListener("lifeos:settings-updated", update); }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
  let alive = true;
  const minimumSplash = new Promise<void>(resolve => window.setTimeout(resolve, 450));
  (async () => {
    const stored = await listInstalledPackages();

    setExtensions((current) => {
      const next = [...current];

      for (const item of stored) {
        // Старые ZIP-копии, созданные автоматически приложением,
        // не должны перекрывать встроенные пакеты.
        if (item.managedByApp === true) continue;

        const existingIndex = next.findIndex((extension) => extension.id === item.manifest.id);
        const existing = existingIndex >= 0 ? next[existingIndex] : undefined;
        const preferences = getExtensionSourcePreferences();
        const preferred = preferences[item.manifest.id];
        const developmentEnabled = Boolean(existing?.hasDevelopment) && !new Set(getDisabledDevelopmentPackages()).has(item.manifest.id);
        const selectedSource: ExtensionSource = preferred === "development" && developmentEnabled ? "development" : "zip";
        const inactive = new Set(getInactiveExtensions());
        const installed: Extension = {
          id: item.manifest.id,
          name: existing?.name || (item.manifest.id === "timer" ? "Таймер" : item.manifest.name),
          description: existing?.description || item.manifest.description || "Установленный ZIP-пакет.",
          icon: existing?.icon || (item.manifest.id === "timer" ? "◷" : "◇"),
          color: existing?.color || "violet",
          installed: !inactive.has(item.manifest.id),
          source: selectedSource,
          hasDevelopment: developmentEnabled,
          hasZip: true,
          version: selectedSource === "development"
            ? developmentExtensions.find((entry) => entry.manifest.id === item.manifest.id)?.manifest.version || existing?.developmentVersion || existing?.version
            : item.manifest.version,
          developmentVersion: developmentExtensions.find((entry) => entry.manifest.id === item.manifest.id)?.manifest.version || existing?.developmentVersion,
          zipVersion: item.manifest.version,
          preinstalled: existing?.preinstalled ?? item.manifest.preinstalled === true,
          secret: existing?.secret ?? item.manifest.secret === true,
          pageLayout: existing?.pageLayout ?? item.manifest.pageLayout,
        };
        if (existingIndex >= 0) next[existingIndex] = installed;
        else next.push(installed);
      }

      return next;
    });
    })().catch((error) => {
      console.error("Не удалось прочитать локальный реестр ZIP-пакетов.", error);
    }).finally(async () => {
      await minimumSplash;
      if (alive) setBooting(false);
    });
  return () => { alive = false; };
  }, []);


  function installExtension(id: string) {
    const inactive = new Set(getInactiveExtensions()); inactive.delete(id); saveInactiveExtensions([...inactive]);
    const disabled = new Set(getDisabledDevelopmentPackages());
    disabled.delete(id);
    localStorage.setItem(DISABLED_DEVELOPMENT_PACKAGES_KEY, JSON.stringify([...disabled]));
    const preferredSource = getExtensionSourcePreferences()[id];
    setExtensions((current) => current.map((item) => item.id === id ? { ...item, installed: true, hasDevelopment: true, source: item.hasZip && preferredSource === "zip" ? "zip" : "development" } : item));
  }
  function toggleExtensionActive(id: string, active: boolean) {
    const currentExtension = extensions.find(item => item.id === id);
    if (currentExtension?.source === "development" || currentExtension?.source === "zip") saveExtensionSourcePreference(id, currentExtension.source);
    const inactive = new Set(getInactiveExtensions());
    if (active) inactive.delete(id); else inactive.add(id);
    saveInactiveExtensions([...inactive]);
    const disabled = new Set(getDisabledDevelopmentPackages());
    if (active) disabled.delete(id); else disabled.add(id);
    localStorage.setItem(DISABLED_DEVELOPMENT_PACKAGES_KEY, JSON.stringify([...disabled]));
    setExtensions(current => current.map(item => item.id === id ? { ...item, installed: active } : item));
    if (!active && extensions.some(item => item.id === id) && extensions.find(item => item.id === id)?.id === activeSectionRef.current) navigate("Главная");
  }

  function switchExtensionSource(id: string) {
    const extension = extensions.find((item) => item.id === id);
    if (!extension?.hasDevelopment || !extension.hasZip) return;
    const source: ExtensionSource = extension.source === "zip" ? "development" : "zip";
    saveExtensionSourcePreference(id, source);
    const development = developmentExtensions.find((entry) => entry.manifest.id === id);
    setExtensions((current) => current.map((item) => item.id === id
      ? { ...item, source, version: source === "development" ? development?.manifest.version || item.developmentVersion : item.zipVersion }
      : item));
  }

  async function clearPackageData(id: string) {
    const extension = extensions.find((item) => item.id === id);
    try { await resetPackage(id, extension?.source === "zip" ? "zip" : "development"); }
    catch (error) { window.alert(error instanceof Error ? error.message : "Не удалось очистить данные пакета."); }
  }
  async function clearAllPackageData() {
    const installed = extensions.filter((item) => item.installed);
    const failed: string[] = [];
    for (const extension of installed) {
      try { await resetPackage(extension.id, extension.source === "zip" ? "zip" : "development"); }
      catch (error) { failed.push(`${extension.name}: ${error instanceof Error ? error.message : "ошибка"}`); }
    }
    if (failed.length) window.alert(`Не удалось очистить данные некоторых расширений:\n${failed.join("\n")}`);
    else window.alert("Данные всех установленных расширений очищены.");
  }

  async function uninstallExtension(id: string) {
    const extension = extensions.find((item) => item.id === id);
    if (extension?.source === "zip") {
      try {
        await removeStoredExtension(id);
      } catch (error) {
        window.alert(error instanceof Error ? error.message : "Не удалось удалить ZIP-пакет.");
        return;
      }
    }
    if (extension?.source === "zip") {
      const development = developmentExtensions.find((item) => item.manifest.id === id);
      const disabled = new Set(getDisabledDevelopmentPackages());
      if (development && !disabled.has(id)) {
        saveExtensionSourcePreference(id, "development");
        setExtensions((current) => current.map((item) => item.id === id ? { ...item, installed: true, source: "development", hasDevelopment: true, hasZip: false, version: development.manifest.version, developmentVersion: development.manifest.version } : item));
      } else {
        setExtensions((current) => current.map((item) => item.id === id ? { ...item, installed: false, source: "catalog", hasZip: false } : item));
      }
    } else {
      const disabled = new Set(getDisabledDevelopmentPackages());
      disabled.add(id);
      localStorage.setItem(DISABLED_DEVELOPMENT_PACKAGES_KEY, JSON.stringify([...disabled]));
      if (extension?.hasZip) {
        saveExtensionSourcePreference(id, "zip");
        setExtensions((current) => current.map((item) => item.id === id ? { ...item, installed: true, source: "zip", hasDevelopment: false, version: item.zipVersion } : item));
      } else {
        setExtensions((current) => current.map((item) => item.id === id ? { ...item, installed: false, hasDevelopment: false } : item));
      }
    }
    const hasFallback = extension?.source === "zip"
      ? Boolean(developmentExtensions.find((item) => item.manifest.id === id) && !new Set(getDisabledDevelopmentPackages()).has(id))
      : Boolean(extension?.hasZip);
    if (extension && (active === extension.name || active === extension.id) && !hasFallback) navigate("Главная");
    try {
      const selected = JSON.parse(localStorage.getItem("lifeos:dashboard-widgets") || "[]") as unknown[];
      const remaining = selected.filter((item) => {
        const widgetId = typeof item === "string" ? item : item && typeof item === "object" && "id" in item && typeof item.id === "string" ? item.id : "";
        return !widgetId.startsWith(`${id}.`);
      });
      localStorage.setItem("lifeos:dashboard-widgets", JSON.stringify(remaining));
    } catch {
      localStorage.removeItem("lifeos:dashboard-widgets");
    }
  }

  if (booting) return <div className={`lifeos-splash theme-${theme}`} style={{ ...getCoreStyle(), "--accent": appSettings.accentColor, background: theme === "dark" ? "#17191e" : "#f5f6f8", color: theme === "dark" ? "#f1f2f5" : "#20242b" } as CSSProperties}><div className="lifeos-splash-mark">L</div><div className="lifeos-spinner"/><div className="lifeos-splash-name">LifeOS</div><div className="lifeos-splash-caption">Подготавливаем ваше пространство</div></div>;

  return <main className={`app theme-${theme} dark-style-${appSettings.darkStyle}`} style={{ ...getCoreStyle(), "--font-scale": appSettings.fontScale, "--accent": appSettings.accentColor } as CSSProperties}>
    <Sidebar active={active} extensions={extensions.filter((item) => item.installed)} collapsed={appSettings.sidebarCollapsed} onToggleCollapsed={() => setSidebarCollapsed(!appSettings.sidebarCollapsed)} onNavigate={navigate} />
    <Workspace active={active} theme={theme} darkStyle={appSettings.darkStyle} onDarkStyleChange={setDarkStyle} fontScale={appSettings.fontScale} onThemeChange={setTheme} onFontScaleChange={setFontScale} extensions={extensions} onInstallExtension={installExtension} onUninstallExtension={uninstallExtension} onToggleExtensionActive={toggleExtensionActive} onSwitchExtensionSource={switchExtensionSource} onClearPackageData={clearPackageData} onClearAllPackageData={clearAllPackageData} onNavigate={navigate} />
    <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} onNavigate={navigate} />
  </main>;
}
