import { validateImageDescriptor } from "./image.js";
import { glyph, spacing, type GlyphSize } from "./foundations.js";
import type { TextVariant } from "./foundations.js";

/**
 * Rating sizes (2026-12-13 Utilverse QA: a record row's five 28pt stars wrapped 4 + 1 beside their value text).
 * `small` is the read-only row size: 14pt stars 4 apart (5 stars = 86pt) next to a caption value. An input keeps
 * `medium`, whose 44pt radio targets need the larger mark.
 */
export type RatingSize = "small" | "medium";
export type RatingValueLabelVisibility = "visible" | "hidden";
export const ratingRecipe = {
  defaults: { size: "medium", valueLabelVisibility: "visible" },
  sizes: {
    small: { star: "xs", gap: "xxs", valueTextVariant: "caption" },
    medium: { star: "lg", gap: "xs", valueTextVariant: "body" },
  },
} as const satisfies Readonly<{
  defaults: Readonly<{ size: RatingSize; valueLabelVisibility: RatingValueLabelVisibility }>;
  sizes: Readonly<Record<RatingSize, Readonly<{ star: GlyphSize; gap: keyof typeof spacing; valueTextVariant: TextVariant }>>>;
}>;
export function resolveRatingSize(size: RatingSize) {
  const recipe = ratingRecipe.sizes[size];
  return { star: glyph[recipe.star], gap: spacing[recipe.gap], gapToken: recipe.gap, valueTextVariant: recipe.valueTextVariant };
}

export type RatingDescriptor = Readonly<{ label: string; value: number | null; max?: number; readOnly?: boolean; size?: RatingSize }>;
/** A bounded row remains a rating rather than an unbounded repeated-icon list.
 * Null means unrated; zero and fractional averages are meaningful only in read-only summaries. */
export function resolveRating({ label, value, max = 5, readOnly = false, size = ratingRecipe.defaults.size }: RatingDescriptor) {
  if (!label.trim()) throw new TypeError("Rating requires a label");
  if (size !== "small" && size !== "medium") throw new TypeError(`Unsupported Rating size: ${String(size)}`);
  if (size === "small" && !readOnly) throw new TypeError("Rating size=\"small\" is the read-only row size; an input keeps medium for its 44pt targets");
  if (!Number.isInteger(max) || max < 1 || max > 10) throw new RangeError("Rating max must be an integer from 1 to 10");
  if (value !== null && (!Number.isFinite(value) || value < 0 || value > max || (!readOnly && (!Number.isInteger(value) || value === 0)))) {
    throw new RangeError("Interactive ratings require whole scores from 1 to max, or null");
  }
  return { max, value, size, fractions: Array.from({ length: max }, (_, index) => Math.max(0, Math.min(1, (value ?? 0) - index))) };
}
export type ComparisonImage = Readonly<{ src: string; width: number; height: number; label: string }>;
export type ImageComparisonDescriptor = Readonly<{ label: string; before: ComparisonImage; after: ComparisonImage; value: number }>;
/** Both pictures share one coordinate system. Reject mismatched aspect ratios
 * instead of silently stretching or cropping the evidence being compared. */
export function resolveImageComparison({ label, before, after, value }: ImageComparisonDescriptor) {
  if (!label.trim()) throw new TypeError("ImageComparison requires a label");
  for (const image of [before, after]) validateImageDescriptor({ ...image, decorative: false, accessibilityLabel: image.label });
  if (!Number.isFinite(value) || value < 0 || value > 100) throw new RangeError("ImageComparison value must be from 0 to 100");
  const aspectRatio = before.width / before.height;
  if (Math.abs(aspectRatio - after.width / after.height) > 0.000001) throw new RangeError("Compared images require the same aspect ratio");
  return { aspectRatio, fraction: value / 100 };
}
