import type { Extension } from "./Extension";
import { DashboardScreen } from "./screens/DashboardScreen";
import { ExtensionsScreen } from "./screens/ExtensionsScreen";
import { ExtensionScreen } from "./screens/ExtensionScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { SyncScreen } from "./screens/SyncScreen";
import { SettingsScreen } from "./screens/SettingsScreen";

type WorkspaceProps = {
  theme: "light" | "dark"; darkStyle: import("../core/settings/AppSettings").DarkStyle; onDarkStyleChange: (value: import("../core/settings/AppSettings").DarkStyle) => void; fontScale: number; onThemeChange: (value: "light" | "dark") => void; onFontScaleChange: (value: number) => void;
  active: string;
  extensions: Extension[];
  onInstallExtension: (id: string) => void;
  onUninstallExtension: (id: string) => void;
  onToggleExtensionActive: (id: string, active: boolean) => void;
  onSwitchExtensionSource: (id: string) => void;
  onClearPackageData: (id: string) => void;
  onClearAllPackageData: () => void;
  onNavigate: (section: string) => void;
};

export function Workspace({ active, theme, darkStyle, onDarkStyleChange, fontScale, onThemeChange, onFontScaleChange, extensions, onInstallExtension, onUninstallExtension, onToggleExtensionActive, onSwitchExtensionSource, onClearPackageData, onClearAllPackageData, onNavigate }: WorkspaceProps) {
  const installedExtensions = extensions.filter((extension) => extension.installed);
  const availableExtensions = extensions.filter((extension) => !extension.installed);
  const activeExtension = installedExtensions.find((extension) => extension.id === active || extension.name === active);

  return <section className={`workspace${activeExtension ? " has-extension-page" : ""}`}>
    {active === "Главная" && <DashboardScreen installedModuleIds={installedExtensions.map((extension) => extension.id)} onOpenExtensions={() => onNavigate("Расширения")} />}
    {active === "Расширения" && <ExtensionsScreen installedExtensions={installedExtensions} availableExtensions={availableExtensions} onInstall={onInstallExtension} onUninstall={onUninstallExtension} onToggleActive={onToggleExtensionActive} onSwitchSource={onSwitchExtensionSource} onClearData={onClearPackageData} onClearAllData={onClearAllPackageData} />}
    {active === "Профиль" && <ProfileScreen />}
    {active === "Настройки" && <SettingsScreen theme={theme} onThemeChange={onThemeChange} darkStyle={darkStyle} onDarkStyleChange={onDarkStyleChange} fontScale={fontScale} onFontScaleChange={onFontScaleChange} />}
    {active === "Синхронизация" && <SyncScreen />}
    {activeExtension && <ExtensionScreen key={`${activeExtension.id}:${activeExtension.source}:${activeExtension.version || ""}`} extension={activeExtension} onOpenExtensions={() => onNavigate("Расширения")} />}
  </section>;
}
