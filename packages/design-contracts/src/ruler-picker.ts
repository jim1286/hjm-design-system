// RulerPicker (Native beta, 2026-12-31): a height, a weight or a temperature chosen by sliding a ruler under a needle.
//
// The range is NumberField's and Slider's (`min`, `max`, `step`, exact decimal snapping), counted here as tick numbers
// so the renderer can draw only the ticks on screen.
import { control, opacity, spacing, stroke } from "./foundations.js";
import { snapToStep, validateNumericRangeConfig, type NumericRangeConfig } from "./number-field.js";
import { semanticColors } from "./semantic-colors.js";

export const rulerPickerRecipe = {
  /** dp between two ticks, which is also how far a finger moves for one step. */
  tickGap: spacing.xs,
  tick: { width: stroke.subtle, minor: spacing.sm, middle: spacing.md, major: spacing.xl, color: semanticColors.border.control },
  needle: { width: stroke.strong, height: spacing.xxxl, color: semanticColors.content.brand },
  label: { width: control.minTouchTarget + spacing.md, color: semanticColors.content.secondary },
  height: spacing.xxxl + spacing.xl,
  disabledOpacity: opacity.disabled,
  /** Ticks between two numbers. */
  majorEvery: 10,
  /** Beyond this the steps are too fine to aim at with a finger; also bounds the list the renderer counts. */
  maxTicks: 10_001,
  /** Ticks the drawn part of the ruler moves by, so the renderer draws again every 20 ticks and not at every one. */
  windowStep: 20,
  /** ms after a drag ends before it counts as stopped, unless a glide begins first. */
  settleDelay: 100,
} as const;

export type RulerScale = Readonly<{
  /** Number of values that can be chosen. */
  count: number;
  valueAt(index: number): number;
  /** The nearest tick to any number. */
  indexOf(value: number): number;
  /** The tick's number counted from zero in steps, not from `min`: 35.5 by 0.1 starts at 355, so 36 is 360. */
  ordinalAt(index: number): number;
}>;

function decimals(value: number): number {
  const [coefficient = "", exponent] = value.toString().split("e");
  const dot = coefficient.indexOf(".");
  return Math.max(0, (dot === -1 ? 0 : coefficient.length - dot - 1) - Number(exponent ?? 0));
}

/** A `max` that is not a whole number of steps from `min` cannot be chosen: the ruler ends at the last step below it. */
export function resolveRulerScale(config: NumericRangeConfig): RulerScale {
  validateNumericRangeConfig(config);
  const step = config.step ?? 1;
  const count = Math.floor((config.max - config.min) / step + 1e-9) + 1;
  if (count > rulerPickerRecipe.maxTicks) throw new RangeError(`RulerPicker takes at most ${rulerPickerRecipe.maxTicks} steps`);
  const places = Math.min(100, Math.max(decimals(config.min), decimals(step)));
  // Rounded once: a `min` between two steps (35.55 by 0.1) rounded tick by tick numbers two neighbours alike.
  const origin = Math.round(config.min / step);
  const clampIndex = (index: number) => Math.min(count - 1, Math.max(0, index));
  return {
    count,
    // `+ 0`: a sum a hair below zero rounds to -0, which number formatters write as "-0".
    valueAt: (index) => Number((config.min + clampIndex(Math.round(index)) * step).toFixed(places)) + 0,
    indexOf: (value) => clampIndex(Math.round((snapToStep(value, config) - config.min) / step)),
    ordinalAt: (index) => origin + index,
  };
}

export type RulerTickKind = "major" | "middle" | "minor";

/** `ordinal` from `RulerScale.ordinalAt`, so numbers fall on round values: 35.5–42 by 0.1 is labelled 36, 37, … */
export function resolveRulerTick(ordinal: number, majorEvery: number): RulerTickKind {
  if (ordinal % majorEvery === 0) return "major";
  return majorEvery % 2 === 0 && ordinal % (majorEvery / 2) === 0 ? "middle" : "minor";
}

/** The tick under the needle for a scroll position. */
export function resolveRulerIndex(offset: number, count: number): number {
  return Math.min(count - 1, Math.max(0, Math.round(offset / rulerPickerRecipe.tickGap)));
}

/** First and last tick to draw for a scroll position: the box and about its own width on either side. */
export function resolveRulerWindow(offset: number, width: number, count: number): Readonly<{ first: number; last: number }> {
  const { tickGap, windowStep } = rulerPickerRecipe;
  const near = Math.floor(resolveRulerIndex(offset, count) / windowStep);
  const reach = Math.ceil((width * 1.5) / tickGap / windowStep);
  return { first: Math.max(0, (near - reach) * windowStep), last: Math.min(count - 1, (near + reach + 1) * windowStep - 1) };
}
