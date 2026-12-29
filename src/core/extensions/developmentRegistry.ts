
import type { ComponentType } from "react";
import type { DiscoveredExtension, ExtensionManifest } from "./types";
import { isExtensionManifest, isSupportedExtensionApi } from "./manifest";

/**
 * Built-in packages live in /packages and are discovered in both DEV and production.
 */

const manifests = import.meta.glob<ExtensionManifest>(
      "../../../packages/*/manifest.json",
      { eager: true, import: "default" }
    );

const packageConfigs = import.meta.glob<{
      lifeos?: {
        runtimeEntry?: string;
      };
    }>("../../../packages/*/package.json", {
      eager: true,
      import: "default",
    });

const entries = import.meta.glob<{ default: ComponentType }>(
      "../../../packages/*/index.tsx"
    );

const runtimeEntries = import.meta.glob<string>(
      "../../../packages/*/**/*.js",
      {
        eager: true,
        query: "?raw",
        import: "default",
      }
    );

const styles = import.meta.glob<string>(
      "../../../packages/*/**/*.css",
      {
        eager: true,
        query: "?raw",
        import: "default",
      }
    );

const widgetEntries = import.meta.glob<{ default: ComponentType }>(
      "../../../packages/*/components/*.tsx"
    );

const widgetFiles = import.meta.glob<{
      moduleId?: string;
      widgets: Array<Record<string, unknown>>;
    }>("../../../packages/*/widgets.json", {
      eager: true,
      import: "default",
    });

function packageDirectoryFrom(path: string, fileName: string): string {
  return path.slice(0, -fileName.length);
}

const rejectedManifestPaths = Object.entries(manifests)
  .filter(([, manifest]) => !isExtensionManifest(manifest) || !isSupportedExtensionApi(manifest))
  .map(([path]) => path);

if (import.meta.env.DEV && rejectedManifestPaths.length) {
  console.error("[LifeOS] Packages rejected by manifest validation:", rejectedManifestPaths);
}

const manifestEntries = Object.entries(manifests).filter(
  ([, manifest]) => isExtensionManifest(manifest) && isSupportedExtensionApi(manifest)
);

export const developmentExtensions: DiscoveredExtension[] =
  manifestEntries.flatMap(([manifestPath, manifest]) => {
    const packageDirectory = packageDirectoryFrom(
      manifestPath,
      "manifest.json"
    );

    const load = entries[`${packageDirectory}index.tsx`] as
    | (typeof entries)[string]
    | undefined;

    const packageConfig =
      packageConfigs[`${packageDirectory}package.json`];

    const runtimeEntry = packageConfig?.lifeos?.runtimeEntry
      ?.replace(/^\.\/+/, "");

    const runtimePath = runtimeEntry
      ? `${packageDirectory}${runtimeEntry}`
      : undefined;

    const entryCode = runtimePath
      ? runtimeEntries[runtimePath]
      : undefined;

    const css = Object.entries(styles)
      .filter(([path]) => path.startsWith(packageDirectory))
      .map(([, content]) => content)
      .join("\n");

    const runtime =
      typeof entryCode === "string"
        ? { entryCode, css }
        : undefined;

    if (!load && !runtime) {
      console.warn(
        `[LifeOS] Package "${manifest.id}" has neither a React entry nor a valid runtime entry.`
      );

      return [];
    }

    return [{
      manifest,
      source: "development" as const,
      ...(load ? { load } : {}),
      ...(runtime ? { runtime } : {}),
    }];
  });

export function getDevelopmentExtension(id: string) {
  return developmentExtensions.find(
    (item) => item.manifest.id === id
  );
}

export function getDevelopmentWidget(id: string) {
  const extension = getDevelopmentExtension(id);

  if (!extension?.manifest.widgetEntry) return undefined;

  const manifestPath = manifestEntries.find(
    ([, item]) => item.id === id
  )?.[0];

  if (!manifestPath) return undefined;

  const packageDirectory = packageDirectoryFrom(
    manifestPath,
    "manifest.json"
  );

  const relativeWidgetEntry = extension.manifest.widgetEntry.replace(
    /^\.\//,
    ""
  );

  return widgetEntries[
    `${packageDirectory}${relativeWidgetEntry}`
  ];
}

type WidgetFile = {
  moduleId?: string;
  widgets: Array<Record<string, unknown>>;
};

const widgetFileEntries = Object.entries(widgetFiles) as Array<
  [string, WidgetFile]
>;

export const developmentWidgetFiles = widgetFileEntries.flatMap(
  ([widgetPath, definition]) => {
    const packageDirectory = packageDirectoryFrom(
      widgetPath,
      "widgets.json"
    );

    const manifest = manifestEntries.find(
      ([path]) =>
        packageDirectoryFrom(path, "manifest.json") === packageDirectory
    )?.[1];

    const moduleId = definition.moduleId || manifest?.id;

    if (!moduleId || !Array.isArray(definition.widgets)) return [];

    return definition.widgets.flatMap((widget) => {
      const title = typeof widget.title === "string" ? widget.title : widget.name;
      if (typeof widget.id !== "string" || typeof title !== "string") return [];
      return [{
        ...widget,
        title,
        moduleId,
      }];
    });
  }
);

if (import.meta.env.DEV) console.info(`[LifeOS] Discovered ${developmentExtensions.length} development package(s):`, developmentExtensions.map((item) => item.manifest.id));
