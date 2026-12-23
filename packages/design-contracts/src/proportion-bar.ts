// ProportionBar (beta, 2026-12-23 redesign): how one total splits into named parts, as a single bar. Choose-window drew it
// twice (walk/ride legs, sun exposure), yajalal for a trade's balance and spint for a member's colours, each with its own
// rounding and spoken text. BarChart has axes and a plot area, Progress is one value toward a goal; neither is a split.
import { chartRecipe } from "./chart.js";
import { themeColor } from "./color-references.js";
import { THEMES, type ResolvedTheme, type ThemeColors } from "./colors.js";
import { resolveDatavizSeriesColor } from "./dataviz.js";
import { glyph, spacing, stroke } from "./foundations.js";
import { contrastRatio } from "./palette-contrast.js";
import { semanticColors } from "./semantic-colors.js";

export type ProportionBarSize = "regular" | "large";

export type ProportionSegment = Readonly<{
  id: string;
  label: string;
  /** Any non-negative amount; the bar divides by the sum. */
  value: number;
  /** `#rrggbb`. Default: the chart series colour at the segment's index, so a chart beside the bar agrees. */
  color?: string;
  /** Shown and spoken instead of the percentage ("12분"). */
  valueLabel?: string;
}>;

export type ProportionBarDescriptor = Readonly<{
  /** What is being divided; the bar's accessible name starts with it. */
  label: string;
  segments: readonly ProportionSegment[];
  /** Shown instead of a legend when every value is 0 or there are no segments. */
  emptyLabel: string;
}>;

export type ResolvedProportionSegment = Readonly<{
  id: string;
  label: string;
  color: string;
  /** Ink for content drawn on the segment. */
  contentColor: string;
  /** Share of the bar, 0–100, unrounded: the drawn width. */
  share: number;
  valueText: string;
}>;

export type ResolvedProportionBar = Readonly<{
  empty: boolean;
  /** Every segment in the given order, 0 included: what the legend lists. */
  segments: readonly ResolvedProportionSegment[];
  /** The segments that take room on the bar. */
  drawn: readonly ResolvedProportionSegment[];
  accessibilityLabel: string;
}>;

export const proportionBarRecipe = {
  defaults: { size: "regular" as ProportionBarSize },
  /** `large` has room for a glyph on the segment. */
  heights: { regular: spacing.sm, large: spacing.xl },
  // The same gap that keeps neighbouring bars of a grouped chart apart.
  gap: chartRecipe.bar.groupGap,
  radius: "full",
  /** A present part never disappears, however small. */
  minSegmentWidth: spacing.xxs,
  content: { size: glyph.xs, minSegmentWidth: glyph.xs + spacing.xxs * 2 },
  // An outline only, not a grey plate: an empty bar must not read as a full segment of a neutral colour.
  empty: { border: semanticColors.border.default, borderWidth: stroke.subtle, text: semanticColors.content.secondary, textVariant: "body" },
  /** For product colours that can match the ground (a white team colour). */
  outline: { color: themeColor("borderControl"), width: stroke.subtle },
  legendGap: spacing.xs,
  /**
   * Non-text contrast (WCAG 1.4.11): only a decorative glyph is drawn on a segment. At text contrast one of three icons
   * turned black beside two white ones. White is tried first; text on a segment would need 4.5 of its own.
   */
  minContrast: 3,
} as const;

function inkOn(background: string, palette: Readonly<Pick<ThemeColors, "onStatusFill">>): string {
  const inks = [palette.onStatusFill, THEMES.light.text, THEMES.dark.bg].map((ink) => [ink, contrastRatio(ink, background)] as const);
  return (inks.find(([, ratio]) => ratio >= proportionBarRecipe.minContrast) ?? [...inks].sort((a, b) => b[1] - a[1])[0]!)[0];
}

/**
 * Whole percentages that add up to 100 (largest remainder). A present part never reads 0% and never the whole: those become
 * `<1%` and `>99%`, which need no translation.
 */
export function resolvePercentLabels(values: readonly number[]): string[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return values.map(() => "0%");
  const exact = values.map((value) => (value / total) * 100);
  const whole = exact.map(Math.floor);
  const missing = 100 - whole.reduce((sum, value) => sum + value, 0);
  exact.map((value, index) => ({ index, rest: value - whole[index]! }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
    .slice(0, missing)
    .forEach(({ index }) => { whole[index]! += 1; });
  return whole.map((percent, index) => {
    const value = values[index]!;
    if (value > 0 && percent === 0) return "<1%";
    if (value < total && percent === 100) return ">99%";
    return `${percent}%`;
  });
}

export function resolveProportionBar({ label, segments, emptyLabel }: ProportionBarDescriptor, theme: ResolvedTheme, palette: Readonly<Pick<ThemeColors, "onStatusFill">> = THEMES[theme]): ResolvedProportionBar {
  if (!label.trim()) throw new TypeError("ProportionBar label must not be empty");
  if (!emptyLabel.trim()) throw new TypeError("ProportionBar emptyLabel must not be empty");
  if (new Set(segments.map(({ id }) => id)).size !== segments.length) throw new TypeError("ProportionBar segment ids must be unique");
  for (const segment of segments) {
    if (!segment.label.trim()) throw new TypeError("ProportionBar segment label must not be empty");
    if (!Number.isFinite(segment.value) || segment.value < 0) throw new RangeError("ProportionBar segment value must be a non-negative number");
  }
  const total = segments.reduce((sum, { value }) => sum + value, 0);
  const percents = resolvePercentLabels(segments.map(({ value }) => value));
  const resolved = segments.map((segment, index): ResolvedProportionSegment => {
    const color = segment.color ?? resolveDatavizSeriesColor(theme, index);
    return {
      id: segment.id, label: segment.label, color, contentColor: inkOn(color, palette),
      share: total > 0 ? (segment.value / total) * 100 : 0,
      valueText: segment.valueLabel ?? percents[index]!,
    };
  });
  const empty = total <= 0;
  return {
    empty,
    segments: resolved,
    drawn: resolved.filter(({ share }) => share > 0),
    accessibilityLabel: `${label}: ${empty ? emptyLabel : resolved.map((segment) => `${segment.label} ${segment.valueText}`).join(", ")}`,
  };
}
