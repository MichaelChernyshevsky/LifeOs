import { DesignTokens } from "./Tokens";
export const Styles = {
  get bg() { return "var(--bg)"; }, get panel() { return "var(--panel)"; },
  get text() { return "var(--text)"; }, get muted() { return "var(--muted)"; },
  get accent() { return "var(--accent)"; }, get border() { return "var(--line)"; },
  get pageMaxWidth() { return DesignTokens.layout.pageMaxWidth; },
  get pagePaddingX() { return DesignTokens.spacing.pageX; },
  get pagePaddingY() { return DesignTokens.spacing.pageY; },
  get controlHeight() { return DesignTokens.control.height; },
  get cardRadius() { return DesignTokens.card.radius; },
} as const;
