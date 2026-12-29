import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { readInstalledPackage } from "../installedPackages";
import { getModuleStorageSnapshot, removeModuleStorageValue, setModuleStorageValue } from "../../storage/ModuleStorage";
import type { ExtensionManifest } from "../types";

type RuntimePackage = {
  manifest: ExtensionManifest;
  entryCode: string;
  css: string;
};

type Props = {
  moduleId: string;
  widgetId?: string;
  className?: string;
  runtime?: RuntimePackage;
};

const SANDBOX_DOCUMENT = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none';">
<style>html,body{margin:0;width:100%;height:100%;min-height:0;background:transparent;color:inherit;font-family:Inter,ui-sans-serif,system-ui,sans-serif}body{overflow:auto}#lifeos-extension-root{margin:0;width:100%;min-height:100%;height:100%;}</style></head>
<body><div id="lifeos-extension-root"></div><script>
(() => {
  const pending = new Map(); let sequence = 0; let started = false; let moduleValues = null;
  let currentViewport = { width: window.innerWidth, height: window.innerHeight };
  const request = (method, payload = {}) => new Promise((resolve, reject) => {
    const id = String(++sequence); pending.set(id, { resolve, reject });
    parent.postMessage({ channel: 'lifeos-extension', type: 'request', id, method, payload }, '*');
    setTimeout(() => { if (pending.has(id)) { pending.delete(id); reject(new Error('LifeOS API timeout')); } }, 8000);
  });
  const send = (method, payload = {}) => parent.postMessage({ channel: 'lifeos-extension', type: 'request', id: String(++sequence), method, payload }, '*');
  window.addEventListener('message', async (event) => {
    if (event.source !== parent || !event.data || event.data.channel !== 'lifeos-extension') return;
    const message = event.data;
    if (message.type === 'viewport') {
      const width = Math.max(0, Number(message.width) || 0);
      const height = Math.max(0, Number(message.height) || 0);
      currentViewport = { width, height };
      document.documentElement.style.setProperty('--lifeos-page-width', width + 'px');
      document.documentElement.style.setProperty('--lifeos-page-height', height + 'px');
      document.body.style.width = '100%';
      document.body.style.minHeight = height + 'px';
      const root = document.getElementById('lifeos-extension-root');
      if (root) { root.style.width = '100%'; root.style.minHeight = height + 'px'; }
      window.dispatchEvent(new CustomEvent('lifeos:viewport-changed', { detail: currentViewport }));
      return;
    }
    if (message.type === 'storage:update' && moduleValues) {
      if (message.removed) moduleValues.delete(message.key); else moduleValues.set(message.key, message.value);
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new Event('lifeos:timer-updated'));
      return;
    }
    if (message.type === 'response') { const item = pending.get(message.id); if (item) { pending.delete(message.id); message.error ? item.reject(new Error(message.error)) : item.resolve(message.value); } return; }
    if (message.type !== 'load' || started) return;
    started = true;
    currentViewport = message.viewport || currentViewport;
    try {
      const snapshot = await request('storage.snapshot');
      const values = new Map(Object.entries(snapshot || {}));
      moduleValues = values;
      const storage = {
        get length() { return values.size; },
        key(index) { return Array.from(values.keys())[index] ?? null; },
        getItem(key) { const value = values.get(String(key)); return value === undefined ? null : value; },
        setItem(key, value) { key = String(key); value = String(value); values.set(key, value); send('storage.set', { key, value }); },
        removeItem(key) { key = String(key); values.delete(key); send('storage.remove', { key }); },
        clear() { for (const key of Array.from(values.keys())) send('storage.remove', { key }); values.clear(); }
      };
      Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
      if (message.css) { const style = document.createElement('style'); style.textContent = message.css; document.head.appendChild(style); }
      const blob = new Blob([message.code], { type: 'text/javascript' });
      const script = document.createElement('script'); script.src = URL.createObjectURL(blob);
      script.onload = async () => {
        try {
          if (typeof window.__lifeosMount !== 'function') {
            throw new Error('Пакет не экспортирует точку монтирования.');
          }

          await window.__lifeosMount(
            document.getElementById('lifeos-extension-root'),
            { widgetId: message.widgetId, viewport: currentViewport }
          );

          parent.postMessage({
            channel: 'lifeos-extension',
            type: 'mounted'
          }, '*');
        } catch (error) {
          parent.postMessage({
            channel: 'lifeos-extension',
            type: 'error',
            message: error instanceof Error ? error.message : String(error)
          }, '*');
        }
      };
      script.onerror = () => parent.postMessage({ channel: 'lifeos-extension', type: 'error', message: 'Не удалось загрузить код пакета.' }, '*');
      document.body.appendChild(script);
    } catch (error) { parent.postMessage({ channel: 'lifeos-extension', type: 'error', message: String(error) }, '*'); }
  });
  parent.postMessage({ channel: 'lifeos-extension', type: 'ready' }, '*');
})();
</script></body></html>`;

function getHostThemeVariables() {
  const host = document.querySelector(".app") || document.documentElement;
  const computed = getComputedStyle(host);

  const names = [
    "--bg",
    "--sidebar",
    "--panel",
    "--panel-2",
    "--line",
    "--text",
    "--muted",
    "--accent",
    "--accent-2",
    "--shadow",
    "--font-scale",
  ];

  const variables = names
    .map((name) => {
      const value = computed.getPropertyValue(name).trim();
      return value ? `${name}:${value}` : "";
    })
    .filter(Boolean);

  const aliases = [
    "--text-primary:var(--text)",
    "--text-secondary:var(--muted)",
    "--border:var(--line)",
    "--surface:var(--panel)",
    "--surface-secondary:var(--panel-2)",
  ];

  return `:root{${[...variables, ...aliases].join(";")}}`;
}

export function SandboxedExtensionFrame({ moduleId, widgetId, className,runtime }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const packageRef = useRef<RuntimePackage | null>(null);
  const readyRef = useRef(false);
  const [status, setStatus] = useState("Загрузка пакета…");
  const [failed, setFailed] = useState(false);

  function sendViewportToFrame() {
    const host = frameRef.current?.parentElement;
    const frame = frameRef.current;
    if (!host || !frame?.contentWindow) return;
    const rect = host.getBoundingClientRect();
    frame.contentWindow.postMessage({ channel: "lifeos-extension", type: "viewport", width: rect.width, height: rect.height }, "*");
  }

  function sendPackageToFrame() {
    const loaded = packageRef.current;
    if (loaded) {
      console.log("[LifeOS ZIP] Package:", loaded.manifest.id);
      console.log("[LifeOS ZIP] JS size:", loaded.entryCode.length);
      console.log("[LifeOS ZIP] CSS size:", loaded.css.length);
      console.log("[LifeOS ZIP] CSS preview:", loaded.css.slice(0, 1000));
    }
    const frame = frameRef.current;
    if (!readyRef.current || !loaded || !frame?.contentWindow) return;
    const css = `${loaded.css}\n${getHostThemeVariables()}\nbody{min-width:0!important}`;
    const rect = frame.parentElement?.getBoundingClientRect();
    frame.contentWindow.postMessage({ channel: "lifeos-extension", type: "load", code: loaded.entryCode, css, widgetId, viewport: rect ? { width: rect.width, height: rect.height } : undefined }, "*");
    sendViewportToFrame();
  }

useEffect(() => {
  let cancelled = false;

  setFailed(false);
  setStatus("Загрузка пакета…");
  packageRef.current = null;

  if (runtime) {
    packageRef.current = runtime;
    sendPackageToFrame();

    return () => {
      cancelled = true;
      packageRef.current = null;
      readyRef.current = false;
    };
  }

  readInstalledPackage(moduleId)
    .then((value) => {
      if (!cancelled) {
        packageRef.current = value;
        sendPackageToFrame();
      }
    })
    .catch((error) => {
      if (!cancelled) {
        setFailed(true);
        setStatus(
          error instanceof Error
            ? error.message
            : "Не удалось прочитать пакет."
        );
      }
    });

  return () => {
    cancelled = true;
    packageRef.current = null;
    readyRef.current = false;
  };
  }, [moduleId, widgetId, runtime]);

  useEffect(() => {
    const host = frameRef.current?.parentElement;
    if (!host) return;
    const observer = new ResizeObserver(() => sendViewportToFrame());
    observer.observe(host);
    window.addEventListener("resize", sendViewportToFrame);
    sendViewportToFrame();
    return () => { observer.disconnect(); window.removeEventListener("resize", sendViewportToFrame); };
  }, [moduleId, widgetId]);

  useLayoutEffect(() => {
    const handleStorageChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ moduleId: string; key: string; value?: string; removed?: boolean }>).detail;
      if (detail?.moduleId !== moduleId || !frameRef.current?.contentWindow) return;
      frameRef.current.contentWindow.postMessage({ channel: "lifeos-extension", type: "storage:update", key: detail.key, value: detail.value, removed: detail.removed }, "*");
    };
    window.addEventListener("lifeos:module-storage-changed", handleStorageChanged);
    const handleMessage = async (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame?.contentWindow || event.source !== frame.contentWindow) return;
      const message = event.data;
      if (!message || message.channel !== "lifeos-extension") return;
      if (message.type === "ready") {
        readyRef.current = true;
        if (!packageRef.current) setStatus("Пакет ещё загружается…");
        sendPackageToFrame();
        return;
      }
      if (message.type === "mounted") { setStatus(""); return; }
      if (message.type === "error") { setFailed(true); setStatus(String(message.message || "Ошибка выполнения расширения.")); return; }
      if (message.type !== "request" || typeof message.id !== "string") return;
      const loaded = packageRef.current;
      const permissions = loaded?.manifest.permissions || [];
      try {
        let value: unknown;
        if (message.method === "storage.snapshot") {
          value = permissions.includes("storage") ? await getModuleStorageSnapshot(moduleId) : {};
        } else if (message.method === "storage.set" && permissions.includes("storage")) {
          const key = String(message.payload?.key ?? "");
          const value = String(message.payload?.value ?? "");
          if (!key || key.length > 256 || value.length > 1024 * 1024) throw new Error("Превышен допустимый размер данных хранилища.");
          await setModuleStorageValue(moduleId, key, value);
          window.dispatchEvent(new CustomEvent("lifeos:module-storage-changed", { detail: { moduleId, key, value } }));
        } else if (message.method === "storage.remove" && permissions.includes("storage")) {
          const key = String(message.payload?.key ?? "");
          if (key.length > 256) throw new Error("Недопустимый ключ хранилища.");
          await removeModuleStorageValue(moduleId, key);
          window.dispatchEvent(new CustomEvent("lifeos:module-storage-changed", { detail: { moduleId, key, removed: true } }));
        } else {
          throw new Error("У пакета нет разрешения на запрошенную операцию.");
        }
        frame.contentWindow?.postMessage({ channel: "lifeos-extension", type: "response", id: message.id, value }, "*");
      } catch (error) {
        frame.contentWindow?.postMessage({ channel: "lifeos-extension", type: "response", id: message.id, error: error instanceof Error ? error.message : "Ошибка API" }, "*");
      }
    };
    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      window.removeEventListener("lifeos:module-storage-changed", handleStorageChanged);
    };
  }, [moduleId, widgetId]);

  console.log("ClassNameIs",className);
  return <div className={className || "extension-runtime-frame"}>
    <iframe key={`${moduleId}:${widgetId || "screen"}`} ref={frameRef} title={`Расширение ${moduleId}`} sandbox="allow-scripts" referrerPolicy="no-referrer" onLoad={() => { readyRef.current = true; sendPackageToFrame(); }} srcDoc={SANDBOX_DOCUMENT} />
    {status && <div className={`extension-runtime-status${failed ? " is-error" : ""}`}>{status}</div>}
  </div>;
}
