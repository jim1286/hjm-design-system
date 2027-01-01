import { compositeColor, type ResolvedTheme } from "./colors.js";
import type { ColorReferencePalette } from "./color-references.js";

export type StatusSurfaceTone = "info" | "success" | "warning" | "attention" | "danger";

/**
 * Pale grounds behind a status (Notice, soft Badge, Tag, AlertDialog mark). The inks are dark so that text reads, and a
 * tenth of a dark brown or green over white is mud: warning and attention came out as the same beige (2027-01-01 review).
 * A light theme therefore owns clear hues; `info` is the product's own brand tint. A dark theme mixes the bright inks,
 * which stay clear there. Every value is opaque, so a map or photo behind never shows through (2026-10-20).
 */
export const statusSurfaceRecipe = {
  light: { success: "#e1f6eb", warning: "#fff4d6", attention: "#ffeedf", danger: "#ffe9e9" },
  darkShare: 0.16,
} as const;

export function resolveStatusSurface(tone: StatusSurfaceTone, theme: ResolvedTheme, palette: ColorReferencePalette): string {
  if (tone === "info") return palette.theme.surfaceSelected;
  if (theme === "light") return statusSurfaceRecipe.light[tone];
  const ink = tone === "danger" ? palette.theme.danger : palette.statusAccents[tone];
  return compositeColor(ink, statusSurfaceRecipe.darkShare, palette.theme.bg);
}
