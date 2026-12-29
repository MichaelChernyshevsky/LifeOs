import type { ExtensionManifest } from "./types";

const PACKAGE_ID_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/;

/**
 * The canonical manifest validator used by both DEV discovery and ZIP install.
 * It validates the package contract, not the execution format of a particular
 * delivery target (DEV uses TSX; installed sandbox packages use bundled JS).
 */
export function isExtensionManifest(value: unknown): value is ExtensionManifest {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;

  const item = value as Record<string, unknown>;
  const isSafeRelativePath = (path: unknown): path is string =>
    typeof path === "string" &&
    path.trim().length > 0 &&
    !path.startsWith("/") &&
    !path.includes("\\") &&
    !path.split("/").includes("..") &&
    !path.split("/").includes("");

  const validCapabilities = item.capabilities === undefined ||
    (!!item.capabilities && typeof item.capabilities === "object" && !Array.isArray(item.capabilities) &&
      Object.entries(item.capabilities as Record<string, unknown>).every(([section, value]) => {
        if (!["backup", "data", "server"].includes(section)) return false;
        if (!value || typeof value !== "object" || Array.isArray(value)) return false;
        return Object.values(value as Record<string, unknown>).every((name) => typeof name === "string" && name.trim().length > 0);
      }));

  const validWidgets = item.widgets === undefined ||
    (typeof item.widgets === "string" && isSafeRelativePath(item.widgets)) ||
    (Array.isArray(item.widgets) && item.widgets.every((widget) => {
      if (!widget || typeof widget !== "object" || Array.isArray(widget)) return false;
      const definition = widget as Record<string, unknown>;
      return typeof definition.id === "string" &&
        typeof definition.name === "string" &&
        typeof definition.entry === "string" &&
        isSafeRelativePath(definition.entry);
    }));

  return (
    typeof item.id === "string" && PACKAGE_ID_PATTERN.test(item.id) &&
    typeof item.name === "string" && item.name.trim().length > 0 &&
    typeof item.version === "string" && item.version.trim().length > 0 &&
    typeof item.apiVersion === "string" && item.apiVersion.trim().length > 0 &&
    isSafeRelativePath(item.entry) &&
    (item.icon === undefined || typeof item.icon === "string") &&
    (item.color === undefined || typeof item.color === "string") &&
    (item.description === undefined || typeof item.description === "string") &&
    validWidgets &&
    validCapabilities &&
    (item.widgetEntry === undefined || isSafeRelativePath(item.widgetEntry)) &&
    (item.permissions === undefined ||
      (Array.isArray(item.permissions) && item.permissions.every((p) => typeof p === "string"))) &&
    (item.preinstalled === undefined || typeof item.preinstalled === "boolean") &&
    (item.secret === undefined || typeof item.secret === "boolean") &&
    (item.pageLayout === undefined || (!!item.pageLayout && typeof item.pageLayout === "object" && !Array.isArray(item.pageLayout) && ((item.pageLayout as Record<string, unknown>).inset === undefined || ["standard", "none"].includes(String((item.pageLayout as Record<string, unknown>).inset)))))
  );
}

export function getManifestPackagePrefix(manifestPath: string): string {
  return manifestPath === "manifest.json"
    ? ""
    : manifestPath.slice(0, -"manifest.json".length);
}

export function isSupportedExtensionApi(manifest: Pick<ExtensionManifest, "apiVersion">): boolean {
  return manifest.apiVersion === "1";
}
