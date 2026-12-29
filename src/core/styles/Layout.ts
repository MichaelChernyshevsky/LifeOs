import type { CSSProperties } from "react";
import type { DashboardWidgetSize } from "../dashboard/widgetRegistry";
import { DesignTokens } from "./Tokens";

export type PackagePageInset = "standard" | "none";
export const LayoutMetrics = {
  page: {
    maxWidth: DesignTokens.layout.pageMaxWidth,
    horizontal: DesignTokens.spacing.pageX,
    vertical: DesignTokens.spacing.pageY,
    compactHorizontal: 22,
    mobileHorizontal: 13,
  },
  widget: DesignTokens.widget,
} as const;
export function getCoreStyle(): CSSProperties {
  return {
    "--lifeos-control-height": `${DesignTokens.control.height}px`,
    "--lifeos-control-radius": `${DesignTokens.control.radius}px`,
    "--lifeos-control-padding-x": `${DesignTokens.control.paddingX}px`,
    "--lifeos-card-radius": `${DesignTokens.card.radius}px`,
    "--lifeos-card-padding": `${DesignTokens.card.padding}px`,
    "--lifeos-font-caption": `${DesignTokens.typography.caption}px`,
    "--lifeos-font-small": `${DesignTokens.typography.small}px`,
    "--lifeos-font-body": `${DesignTokens.typography.body}px`,
    "--lifeos-font-subtitle": `${DesignTokens.typography.subtitle}px`,
    "--lifeos-font-title": `${DesignTokens.typography.title}px`,
    "--lifeos-font-heading": `${DesignTokens.typography.heading}px`,
    "--lifeos-sidebar-width": `${DesignTokens.layout.sidebarWidth}px`,
    "--lifeos-sidebar-collapsed-width": `${DesignTokens.layout.sidebarCollapsedWidth}px`,
    "--lifeos-page-max-width": `${LayoutMetrics.page.maxWidth}px`,
    "--lifeos-page-padding-x": `${LayoutMetrics.page.horizontal}px`,
    "--lifeos-page-padding-y": `${LayoutMetrics.page.vertical}px`,
    "--lifeos-widget-columns-count": LayoutMetrics.widget.columns,
    "--lifeos-widget-cell-width": `${LayoutMetrics.widget.cellWidth}px`,
    "--lifeos-widget-cell-height": `${LayoutMetrics.widget.cellHeight}px`,
    "--lifeos-widget-gap": `${LayoutMetrics.widget.gap}px`,
  } as CSSProperties;
}
export function getPageStyle(inset: PackagePageInset = "standard"): CSSProperties {
  return {
    ...getCoreStyle(),
    "--lifeos-page-padding-x": inset === "none" ? "0px" : "clamp(13px, 3vw, 42px)",
    "--lifeos-page-padding-y": inset === "none" ? "0px" : "clamp(20px, 2.4vw, 34px)",
    "--lifeos-page-inset": inset,
  } as CSSProperties;
}
export function getWidgetMetrics(size: DashboardWidgetSize) {
  const [columns, rows] = size.split("x").map(Number);
  return {
    columns, rows,
    width: columns * LayoutMetrics.widget.cellWidth + (columns - 1) * LayoutMetrics.widget.gap,
    height: rows * LayoutMetrics.widget.cellHeight + (rows - 1) * LayoutMetrics.widget.gap,
    minHeight: rows * LayoutMetrics.widget.cellHeight + (rows - 1) * LayoutMetrics.widget.gap,
  };
}
export function getWidgetStyle(size: DashboardWidgetSize): CSSProperties {
  const metrics = getWidgetMetrics(size);
  return {
    "--lifeos-widget-columns": metrics.columns,
    "--lifeos-widget-rows": metrics.rows,
    "--lifeos-widget-width": `${metrics.width}px`,
    "--lifeos-widget-height": `${metrics.minHeight}px`,
  } as CSSProperties;
}
export function getWidgetPreviewStyle(size: DashboardWidgetSize): CSSProperties {
  const metrics = getWidgetMetrics(size);
  const scale = LayoutMetrics.widget.previewScale;
  return { width: `${Math.round(metrics.width * scale)}px`, height: `${Math.round(metrics.height * scale)}px` };
}
export function getControlStyle(): CSSProperties {
  return { minHeight: `${DesignTokens.control.height}px`, borderRadius: `${DesignTokens.control.radius}px` };
}
export function getCardStyle(): CSSProperties {
  return { borderRadius: `${DesignTokens.card.radius}px`, padding: `${DesignTokens.card.padding}px` };
}
