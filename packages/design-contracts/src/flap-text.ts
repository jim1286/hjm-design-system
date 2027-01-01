// FlapText (beta, 2027-01-01): a split-flap board. Only the cells whose character changed fall, the way the real board
// turns. The numbers are Unairplane's (FlapBoard.tsx). Display only: a field stays OtpField or the product's own.
import { themeColor, type ColorReference } from "./color-references.js";
import { heroNumeric } from "./foundations.js";

export type FlapTextSize = "tiny" | "small" | "medium" | "large";
export type FlapTextColor = "ink" | "leaf" | "leafUpper" | "hinge" | "edge";
/** The product's own board colors as plain color strings; the ones left out stay the theme's. */
export type FlapTextAppearance = Readonly<Partial<Record<FlapTextColor, string>>>;
export type FlapTextMetrics = Readonly<{ width: number; height: number; fontSize: number; gap: number; separator: Readonly<{ width: number; dot: number; gap: number }> }>;

export const flapTextRecipe = {
  /**
   * The characters are parts of an object, not text in the type scale, so `small` and `medium` stand above its 24 cap.
   * `large` stays at the hero number (Unairplane drew 52) and, like it, is for one value a screen.
   */
  sizes: {
    tiny: { width: 19, height: 28, fontSize: 18, gap: 2, separator: { width: 5, dot: 2, gap: 5 } },
    small: { width: 33, height: 48, fontSize: 32, gap: 3, separator: { width: 8, dot: 4, gap: 8 } },
    medium: { width: 36, height: 52, fontSize: 34, gap: 3, separator: { width: 9, dot: 4, gap: 9 } },
    large: { width: 46, height: 64, fontSize: heroNumeric.fontSize, gap: 4, separator: { width: 12, dot: 4, gap: 11 } },
  } satisfies Readonly<Record<FlapTextSize, FlapTextMetrics>>,
  defaults: { size: "medium" as FlapTextSize },
  colors: {
    ink: themeColor("text"), leaf: themeColor("surface"), leafUpper: themeColor("contentBrand", 0.06),
    hinge: themeColor("border"), edge: themeColor("border"),
  } satisfies Readonly<Record<FlapTextColor, ColorReference>>,
  hinge: 1.5,
  /** Milliseconds and degrees. `easing` is ease-out cubic for hosts that take a CSS curve. */
  fall: { duration: 210, stagger: 45, staggerCells: 6, angle: -86, opacity: 0.25, perspective: 400, easing: "cubic-bezier(0.33, 1, 0.68, 1)" },
} as const;

/** The colon is printed between leaves. It never falls and takes no turn. */
export function isFlapSeparator(char: string): boolean { return char === ":"; }

/** One character a cell. `length` is the least number of cells: a longer value is never cut. */
export function resolveFlapCells(value: string, length = 0): readonly string[] {
  if (!Number.isInteger(length) || length < 0) throw new RangeError("FlapText length must be a whole number of cells");
  const cells = [...value];
  while (cells.length < length) cells.push(" ");
  return cells;
}

/** How long each changed cell waits before it falls, from the start edge; null for a cell that stays as it is. */
export function resolveFlapDelays(previous: readonly string[], cells: readonly string[]): readonly (number | null)[] {
  let turn = 0;
  return cells.map((char, index) => char === (previous[index] ?? " ") || isFlapSeparator(char) ? null
    : Math.min(turn++, flapTextRecipe.fall.staggerCells) * flapTextRecipe.fall.stagger);
}
