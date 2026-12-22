/** A persisted preference is an application concern; this package only defines valid values. */
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = Exclude<ThemePreference, "system">;

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

/**
 * Product code chooses colors by meaning, never by a raw palette name.
 * Both themes deliberately expose exactly the same keys.
 */
export type ThemeColors = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceAccent: string;
  /** Selection is independent of brand surfaces and primary actions. */
  surfaceSelected: string;
  border: string;
  /**
   * Outline of an interactive control that must read stronger than the shared
   * hairline. Separate from `border` because a resting control needs to be
   * findable while a surface edge should stay quiet, and separate from
   * `textSub` because a text-strength outline makes an unselected control read
   * heavier than the selected one beside it.
   */
  borderControl: string;
  text: string;
  textBody: string;
  textMuted: string;
  textSub: string;
  textWeak: string;
  primary: string;
  contentBrand: string;
  danger: string;
  onPrimary: string;
  /** Opaque status plates keep white badge copy legible in both themes. */
  onStatusFill: string;
  neutralFill: string;
  strongFill: string;
  dangerFill: string;
  onDanger: string;
};

const light = {
  bg: "#ffffff",
  surface: "#ffffff",
  surfaceAlt: "#ebeef2",
  surfaceAccent: "#c9e2ff",
  surfaceSelected: "#f0f1f3",
  border: "#e5e8eb",
  // The lightest step that still reaches 3:1 on white (3.04). It was #6b7684 (4.62), and controls outlined that
  // strongly covered the screen with lines (2026-12-23).
  borderControl: "#8b95a1",
  text: "#191f28",
  textBody: "#333d4b",
  textMuted: "#4e5968",
  textSub: "#646f7c",
  textWeak: "#8b95a1",
  primary: "#0369a1",
  contentBrand: "#075985",
  danger: "#b71919",
  onPrimary: "#ffffff",
  onStatusFill: "#ffffff",
  neutralFill: "#4e5968",
  strongFill: "#333d4b",
  dangerFill: "#b91c1c",
  onDanger: "#ffffff",
} as const satisfies ThemeColors;

/** Mirrors light's neutrals; see docs/theme-palette.md before editing a value. */
const dark = {
  bg: "#0d1116",
  surface: "#161b22",
  surfaceAlt: "#1e232a",
  surfaceAccent: "#224159",
  surfaceSelected: "#30343b",
  border: "#3a434f",
  borderControl: "#6b7684",
  text: "#f3f5f7",
  textBody: "#e1e5ea",
  textMuted: "#cad0d8",
  textSub: "#9ba5b0",
  textWeak: "#8b96a2",
  primary: "#0476b4",
  contentBrand: "#51bff6",
  danger: "#f87171",
  onPrimary: "#ffffff",
  onStatusFill: "#ffffff",
  neutralFill: "#4e5968",
  strongFill: "#333d4b",
  dangerFill: "#b91c1c",
  onDanger: "#ffffff",
} as const satisfies ThemeColors;

export const THEMES: Readonly<
  Record<ResolvedTheme, Readonly<ThemeColors>>
> = { light, dark };

/** Generic emphasis roles. Product-specific meanings are mapped by each consumer. */
export type AccentTone = "info" | "success" | "warning" | "attention";

export const ACCENTS: Readonly<
  Record<ResolvedTheme, Readonly<Record<AccentTone, string>>>
> = {
  light: {
    // The default blue's own family; a violet info competed with it (2026-12-23).
    info: "#075985",
    success: "#065f46",
    warning: "#92400e",
    attention: "#9a3412",
  },
  dark: {
    info: "#51bff6",
    success: "#34d399",
    warning: "#fbbf24",
    attention: "#fb923c",
  },
};

/** Solid emphasis fills always pair with `onAccentFill`. */
export const accentFill: Readonly<Record<AccentTone, string>> = {
  info: "#075985",
  success: "#065f46",
  warning: "#92400e",
  attention: "#9a3412",
};

export const onAccentFill = "#ffffff";

export const accentTint = {
  weak: 0.1,
  base: 0.15,
  strong: 0.2,
  border: 0.3,
} as const;

/**
 * HJM organization surfaces' default signature. Renderers translate the
 * normalized coordinates. Product identity is owned by each product adapter;
 * consumers must not treat this value as every product's automatic brand.
 */
export const brandGradient = {
  from: "#0369a1",
  to: "#155dfc",
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

export const onBrandGradient = "#ffffff";

/** `hex` at `alpha` laid over an opaque `ground`, as one opaque colour. */
export function compositeColor(hex: string, alpha: number, ground: string): string {
  withAlpha(hex, alpha);
  withAlpha(ground, 1);
  const channel = (value: string, offset: number) => Number.parseInt(value.slice(offset, offset + 2), 16);
  return `#${[1, 3, 5].map((offset) =>
    Math.round(channel(hex, offset) * alpha + channel(ground, offset) * (1 - alpha)).toString(16).padStart(2, "0")).join("")}`;
}

/** Add an alpha channel without coupling callers to a CSS or React Native helper. */
export function withAlpha(hex: string, alpha: number): string {
  const match = /^#([0-9a-fA-F]{6})$/.exec(hex);
  if (!match) {
    throw new TypeError("A six-digit hex color is required");
  }
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
    throw new RangeError("Alpha must be a finite number between 0 and 1");
  }

  const source = match[1]!;
  const channels = [0, 2, 4].map((offset) =>
    Number.parseInt(source.slice(offset, offset + 2), 16),
  );
  return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`;
}
