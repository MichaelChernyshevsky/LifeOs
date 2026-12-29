
import { useEffect, useState, type ComponentType } from "react";
import type { Extension } from "../Extension";
import { getDevelopmentExtension } from "../../core/extensions/developmentRegistry";
import { SandboxedExtensionFrame } from "../../core/extensions/runtime/SandboxedExtensionFrame";
import { getPageStyle } from "../../core/styles/Layout";
import { ExtensionIcon } from "../ExtensionIcon";

type ExtensionScreenProps = {
  extension: Extension;
  onOpenExtensions: () => void;
};

export function ExtensionScreen({
  extension,
  onOpenExtensions,
}: ExtensionScreenProps) {
  const [Module, setModule] = useState<ComponentType | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;

    setModule(null);
    setLoadError(false);

    if (extension.source === "zip") {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const discovered = getDevelopmentExtension(extension.id);

    if (!discovered?.load) {
      setLoadError(true);
      setLoading(false);

      return () => {
        active = false;
      };
    }

    setLoading(true);

    discovered
      .load()
      .then((loaded) => {
        if (!active) return;

        if (!loaded.default) {
          setLoadError(true);
          return;
        }

        setModule(() => loaded.default);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [extension.id, extension.source]);

  const development = getDevelopmentExtension(extension.id);
  const pageInset = development?.manifest.pageLayout?.inset ?? extension.pageLayout?.inset ?? "standard";
  const pageStyle = getPageStyle(pageInset);

  if (extension.source === "zip") {
    return <div className="extension-screen-host"><div className={`extension-package-viewport ${pageInset === "none" ? "extension-package-viewport--flush" : ""}`} style={pageStyle}><SandboxedExtensionFrame moduleId={extension.id} className="extension-runtime-frame extension-runtime-screen" /></div></div>;
  }

  // Development packages should use their native React entry first. Runtime
  // sandbox is reserved for installed ZIP packages and React-less packages.
  if (Module) return <div className="extension-screen-host"><div className={`extension-package-viewport ${pageInset === "none" ? "extension-package-viewport--flush" : ""}`} style={pageStyle}><Module /></div></div>;

  if (development?.runtime) {
    return <div className="extension-screen-host"><div className={`extension-package-viewport ${pageInset === "none" ? "extension-package-viewport--flush" : ""}`} style={pageStyle}><SandboxedExtensionFrame moduleId={extension.id} className="extension-runtime-frame extension-runtime-screen" runtime={{ manifest: development.manifest, entryCode: development.runtime.entryCode, css: development.runtime.css }} /></div></div>;
  }

  return (
    <div className="dashboard">
      <div className="page-heading">
        <div>
          <div className="overline">РАСШИРЕНИЕ LIFEOS</div>
          <h1>{extension.name}</h1>
          <p>{extension.description}</p>
        </div>
      </div>

      <div className="panel module-placeholder">
        <div className="module-placeholder-icon"><ExtensionIcon id={extension.id} size={28}/></div>

        <h2>
          {loading
            ? "Загрузка расширения..."
            : loadError
              ? "Не удалось загрузить пакет"
              : "Пакет установлен"}
        </h2>

        <p>
          {loading
            ? "Подождите, интерфейс расширения загружается."
            : "Не удалось найти или загрузить интерфейс этого расширения."}
        </p>

        <button className="text-link" onClick={onOpenExtensions}>
          Перейти к расширениям
        </button>
      </div>
    </div>
  );
}
