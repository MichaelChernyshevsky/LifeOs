import { useEffect, useState, type ChangeEvent } from "react";
import { listInstalledPackages } from "../../core/extensions/installedPackages";
import { developmentExtensions } from "../../core/extensions/developmentRegistry";
import { createBackup, restoreBackup, validateBackup } from "../../core/sync/BackupManager";
import { getPageStyle } from "../../core/styles/Layout";

type PackageOption = { id: string; name: string; version: string };
export function SyncScreen() {
  const [packages, setPackages] = useState<PackageOption[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [includeAppSettings, setIncludeAppSettings] = useState(true);
  useEffect(() => {
    listInstalledPackages().then((items) => {
      const byId = new Map(items.map((item) => [item.manifest.id, { id: item.manifest.id, name: item.manifest.name, version: item.manifest.version }]));
      for (const item of developmentExtensions) if (!byId.has(item.manifest.id)) byId.set(item.manifest.id, { id: item.manifest.id, name: item.manifest.name, version: item.manifest.version });
      const values = [...byId.values()];
      setPackages(values); setSelected(values.map((item) => item.id));
    }).catch(() => setMessage("Не удалось получить список установленных ZIP-пакетов."));
  }, []);
  function toggle(id: string) { setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]); }
  async function download() {
    setBusy(true); setMessage("");
    try {
      const backup = await createBackup(selected, includeAppSettings);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = `lifeos-backup-${new Date().toISOString().slice(0,10)}.json`; anchor.click(); URL.revokeObjectURL(url);
      setMessage("Резервная копия создана.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Не удалось создать копию."); }
    finally { setBusy(false); }
  }
  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    setBusy(true); setMessage("");
    try {
      const backup = await validateBackup(JSON.parse(await file.text()));
      const result = await restoreBackup(backup);
      setMessage(`Восстановлено пакетов: ${result.restored.length}.${result.missing.length ? ` Не установлены: ${result.missing.join(", ")}.` : ""}`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Не удалось восстановить копию."); }
    finally { setBusy(false); }
  }
  return <div className="dashboard sync-page" style={getPageStyle()}>
    <div className="page-heading"><div><div className="overline">ДАННЫЕ LIFEOS</div><h1>Синхронизация</h1><p>Резервное копирование и восстановление данных установленных пакетов.</p></div></div>
    <section className="panel sync-backup-panel">
      <div><h2>Резервная копия</h2><p>Выберите пакеты, данные которых нужно включить в JSON-файл.</p></div>
      <label className="backup-settings-option"><input type="checkbox" checked={includeAppSettings} onChange={e => setIncludeAppSettings(e.target.checked)}/><span><b>Настройки приложения</b><small>Тема, размер шрифта, акцентный цвет и состояние меню</small></span></label><div className="backup-package-list">{packages.map((item) => <label key={item.id}><input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)}/><span><b>{item.name}</b><small>v{item.version}</small></span></label>)}</div>
      <div className="backup-actions"><button className="primary-button" disabled={busy || !selected.length} onClick={download}>Скачать файл</button><label className="secondary-button backup-upload">Восстановить из файла<input type="file" accept=".json,application/json" onChange={restore} disabled={busy}/></label></div>
      {message && <p className="backup-message" role="status">{message}</p>}
      <small className="backup-note">Резервная копия включает данные выбранных установленных ZIP-пакетов. Код пакетов в файл не добавляется.</small>
    </section>
  </div>;
}
