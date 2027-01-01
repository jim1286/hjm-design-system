import {
  withAlpha,
  type AccentTone,
  type ThemeColors,
} from "./colors.js";
import { resolvePaletteTheme } from "./palette-contrast.js";
import { resolveStatusSurface, type StatusSurfaceTone } from "./status-surface.js";

/**
 * Recipes point at semantic colors instead of copying a palette value.
 * Renderers resolve the reference with the active theme and accent map.
 */
export type ThemeColorReference = Readonly<{
  source: "theme";
  key: keyof ThemeColors;
  alpha?: number;
}>;

export type AccentColorReference = Readonly<{
  source: "accent";
  key: AccentTone;
  alpha?: number;
}>;

export type AccentFillReference = Readonly<{
  source: "accentFill";
  key: AccentTone;
  alpha?: number;
}>;

/**
 * A colour that must not follow the palette: the thumb of a Switch or Slider is white in both themes, because it reads
 * as an object lying on the track and a product's dark canvas would turn it into a hole (2026-12-23).
 */
export type FixedColorReference = Readonly<{
  source: "fixed";
  key: `#${string}`;
  alpha?: number;
}>;

/** Pale ground behind a status (`resolveStatusSurface`): an owned hue on light, a mix of the bright ink on dark. */
export type StatusSurfaceReference = Readonly<{
  source: "statusSurface";
  key: StatusSurfaceTone;
  alpha?: number;
}>;

export type ColorReference =
  | StatusSurfaceReference
  | FixedColorReference
  | ThemeColorReference
  | AccentColorReference
  | AccentFillReference;

export type ColorReferencePalette = Readonly<{
  theme: Readonly<ThemeColors>;
  /** Generic feedback roles. Product aliases belong in a separate product map. */
  statusAccents: Readonly<Record<AccentTone, string>>;
  /** Solid fills stay generic too; products may map their vocabulary separately. */
  statusAccentFills: Readonly<Record<AccentTone, string>>;
}>;

function assertAlpha(alpha: number): void {
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
    throw new RangeError("Color reference alpha must be between 0 and 1");
  }
}

export function themeColor<K extends keyof ThemeColors>(
  key: K,
  alpha?: number,
): Readonly<{ source: "theme"; key: K; alpha?: number }> {
  if (alpha === undefined) return { source: "theme", key };
  assertAlpha(alpha);
  return { source: "theme", key, alpha };
}

export function accentColor<K extends AccentTone>(
  key: K,
  alpha?: number,
): Readonly<{ source: "accent"; key: K; alpha?: number }> {
  if (alpha === undefined) return { source: "accent", key };
  assertAlpha(alpha);
  return { source: "accent", key, alpha };
}

export function solidAccentColor<K extends AccentTone>(
  key: K,
  alpha?: number,
): Readonly<{ source: "accentFill"; key: K; alpha?: number }> {
  if (alpha === undefined) return { source: "accentFill", key };
  assertAlpha(alpha);
  return { source: "accentFill", key, alpha };
}

export function fixedColor(key: `#${string}`, alpha?: number): FixedColorReference {
  if (alpha === undefined) return { source: "fixed", key };
  assertAlpha(alpha);
  return { source: "fixed", key, alpha };
}

export function statusSurface(key: StatusSurfaceTone): StatusSurfaceReference {
  return { source: "statusSurface", key };
}

/** Resolve a recipe color without coupling the recipe to CSS or React Native. */
export function resolveColorReference(
  reference: ColorReference,
  palette: ColorReferencePalette,
): string {
  const value = reference.source === "fixed"
    ? reference.key
    : reference.source === "statusSurface"
    ? resolveStatusSurface(reference.key, resolvePaletteTheme(palette.theme), palette)
    : reference.source === "theme"
      ? palette.theme[reference.key]
      : reference.source === "accent"
        ? palette.statusAccents[reference.key]
        : palette.statusAccentFills[reference.key];

  if (typeof value !== "string") {
    throw new TypeError(
      `Missing ${reference.source} color for semantic key \"${reference.key}\"`,
    );
  }

  return reference.alpha === undefined || reference.alpha === 1
    ? value
    : withAlpha(value, reference.alpha);
}
