
import type { ComponentType } from "react";

export type ExtensionWidgetManifest = {
  id: string;
  name: string;
  entry: string;
};

export type ExtensionManifest = {
  id: string;
  name: string;
  description?: string;

  icon: string;
  color: string;

  version: string;
  apiVersion: string;
  entry: string;

  permissions?: string[];
  /** DEV manifest: inline widget declarations. Installed ZIP: path to widgets.json. */
  widgets?: ExtensionWidgetManifest[] | string;
  widgetEntry?: string;
  preinstalled?: boolean;
  /** Hide from the default catalog; reveal when the user searches for the package. */
  secret?: boolean;
  /** App-owned outer spacing for the package page. */
  pageLayout?: { inset?: "standard" | "none" };
  capabilities?: {
    backup?: { export?: string; import?: string };
    data?: { clear?: string };
    server?: { save?: string; load?: string; delete?: string; sync?: string };
  };
};

export type DiscoveredExtension = {
  manifest: ExtensionManifest;
  source: "development" | "installed";
  load?: () => Promise<{ default: ComponentType }>;

  runtime?: {
    entryCode: string;
    css: string;
  };
};
