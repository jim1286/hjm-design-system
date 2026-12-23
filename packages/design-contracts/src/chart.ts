import type { BehaviorContract } from "./behaviors.js";
import { datavizChromeTokens } from "./dataviz.js";
import { radius, spacing, stroke, typography } from "./foundations.js";
import { compositeColor } from "./colors.js";
import type { ColorReference } from "./color-references.js";
import { semanticColors } from "./semantic-colors.js";

/**
 * Chart geometry contract (2026-10-14, user request: "absorb the well-known chart libraries into our
 * system"). Until 1.20 HJM only shipped dataviz *tokens* and delegated drawing to product libraries
 * (see docs/chart.md for the earlier decision). Products then rebuilt the same scrubbing line chart,
 * bars, and stat tables separately (Yajalal's StockChart/RecordTable), so drawing moves into HJM.
 *
 * Everything here is renderer-neutral math: both the Web (SVG DOM) and Native (react-native-svg)
 * renderers receive the same coordinates, paths and accessibility summaries and only paint them.
 * The public shapes were studied from — not copied from — these MIT/ISC libraries:
 * - react-native-wagmi-charts: line + cursor crosshair, price/datetime text driven by the focused index
 * - victory-native (XL): CartesianChart x/y keys, chart press state, rounded bars, domain padding
 * - react-native-gifted-charts: bar/line/pie/radar props (focus on press, stacked bars, donut center)
 * - Recharts: series/category data model, stacking, nice ticks, radar polar grid
 * - d3-shape / d3-scale: monotone-X cubic curve (Fritsch–Carlson) and "nice" tick steps (algorithms
 *   re-derived here; no source is vendored)
 */

export type ChartValue = number | null;

export type ChartSeries = Readonly<{
  id: string;
  /** Visible legend text and the series' accessible name. Product-localized. */
  label: string;
  /** One value per category; `null` is a missing observation (drawn as a gap, never as zero). */
  values: readonly ChartValue[];
  /** Product-owned series color; renderers fall back to the dataviz series palette by index. */
  color?: string;
  /**
   * Line role (2026-11-26, Yajalal: one season compared against earlier seasons on one shared axis). `context` lines are
   * thinner, never filled and painted beneath `primary` ones, so a highlighted series stays readable over the others.
   */
  emphasis?: ChartSeriesEmphasis;
  /** Line pattern, so context series differ by more than color. */
  stroke?: ChartSeriesStroke;
  /**
   * Per value: observations the product judges too small a sample (e.g. a month with one plate appearance). They stay
   * focusable and announced, but are drawn as hollow points off the line, left out of the automatic value domain and
   * pinned to the plot edge when outside it, so a single outlier cannot flatten every other line.
   */
  lowSample?: readonly boolean[];
}>;
export type ChartSeriesEmphasis = "primary" | "context";
export type ChartSeriesStroke = "solid" | "dashed";

export type ChartInsets = Readonly<{ top: number; right: number; bottom: number; left: number }>;
export type ChartCurve = "linear" | "monotone" | "step";

/**
 * Where a series without its own `color` takes its colour. `dataviz` (default): the series palette by index, as before.
 * `brand`: a chart with one series draws it in the theme's brand ink (`chartRecipe.brandSeries`), so a record chart on a
 * green product reads as the product's own instead of the palette's blue (2026-12-13 Utilverse QA). Two or more series
 * keep the palette even with `brand`: they must stay apart, and one brand series among palette colours would read as
 * the highlighted one. A series' own `color` wins either way.
 */
export type ChartTone = "dataviz" | "brand";

/** True when `tone` paints this chart's series in the brand ink (only a single-series chart). */
export function usesChartBrandSeries(tone: ChartTone, seriesCount: number): boolean {
  return tone === "brand" && seriesCount === 1;
}
export type ChartOrientation = "vertical" | "horizontal";
export type ChartBarLayout = "grouped" | "stacked";
/**
 * ChartLegend arrangement (2026-10-23). `stack`: one row per series (32 minimum row, values aligned at the end).
 * `inline`: entries flow on one line and wrap — a compact key under a map or chart. Choose-window's map legend could
 * not adopt ChartLegend because Native only stacked rows.
 */
export type ChartLegendLayout = "stack" | "inline";

/** Fixed selected-value summary shared by Cartesian charts. Text and the primary series are product inputs. */
export type ChartSummaryOptions = Readonly<{ label?: string; seriesId?: string; compact?: boolean }>;

/** Preserve missing values and numeric extrema; paint order must not choose the product's primary series. */
export function resolveChartSummary(categories: readonly string[], series: readonly ChartSeries[], focus: number | null, options: ChartSummaryOptions) {
  const primary = options.seriesId === undefined ? series[0] : series.find(item => item.id === options.seriesId);
  if (!primary) throw new TypeError(`Unknown chart summary series: ${options.seriesId ?? "(empty)"}`);
  const index = focus !== null && Number.isInteger(focus) && focus >= 0 && focus < categories.length ? focus : null;
  const value = index === null ? null : primary.values[index];
  const marks = seriesExtremes(primary.values);
  const extreme = (at: number) => ({ category: categories[at]!, value: primary.values[at]! as number });
  return {
    primary,
    label: options.label ?? primary.label,
    category: index === null ? null : categories[index]!,
    value: isChartNumber(value) ? value : null,
    items: [primary, ...series.filter(item => item.id !== primary.id)].map(item => {
      const selected = index === null ? null : item.values[index];
      return { series: item, index: series.indexOf(item), value: isChartNumber(selected) ? selected : null };
    }),
    high: marks ? extreme(marks.max) : null,
    low: marks ? extreme(marks.min) : null,
  };
}

/**
 * As many readable category labels as the measured plot width fits, without shrinking typography. A fixed cap of four
 * and a 48px minimum step hid months that fit (2026-11-06 user request: show every month of a season), so the step is
 * the widest label plus a gap and every category shows when they all fit; longer or denser labels still thin out.
 *
 * `width` is the distance from the first category's label position to the last one's: the plot width for LineChart
 * (points on the plot edges), the span between the first and last band centers for vertical BarChart. `fontSize` is the
 * label size the renderer draws (profile typography and text scale included); it defaults to the contract caption size.
 *
 * Shown labels sit on whole category positions, so two neighbours can be fewer positions apart than the average spread.
 * Counting labels from the average let 26 daily bars put two labels one position apart and overlap (2026-12-19 Utilverse
 * trend screen), so the count comes from the smallest whole stride whose width clears `step`.
 *
 * @deprecated Use `resolveChartCategoryLabels`, which also places each label. This function spaces label centres only and
 * leaves the end labels' placement to the caller, so an end label drawn centred on a bar ran past the chart's edge and an
 * end label pulled inside could crowd its neighbour (2026-12-19 Utilverse trend screen). Kept because 2.8 published it.
 */
export function resolveChartCategoryTicks(categories: readonly string[], width: number, fontSize: number = typography[chartRecipe.chrome.labelVariant].fontSize): readonly number[] {
  if (!categories.length) return [];
  if (categories.length === 1) return [0];
  if (width <= 0) return [];
  const estimatedWidth = (label: string) => estimateChartLabelWidth(label, fontSize);
  const gap = spacing.sm;
  if (estimatedWidth(categories[0]!) + estimatedWidth(categories.at(-1)!) + gap > width) return [0];
  const step = Math.max(...categories.map(label => estimatedWidth(label) + gap));
  const intervals = categories.length - 1;
  const stride = Math.max(1, Math.ceil(step * intervals / width));
  const count = Math.max(2, Math.floor(intervals / stride) + 1);
  return Array.from({ length: count }, (_, index) => Math.round(index * intervals / (count - 1)));
}

/** A category label to draw: its category index and the x of its centre (draw it with a middle anchor). */
export type ChartCategoryLabel = Readonly<{ index: number; x: number }>;

/**
 * The category labels drawn under a Cartesian plot, and where. `positions` is each category's x (LineChart points, or
 * vertical BarChart band centres); `bounds` is the horizontal room the labels may use. Both charts pass the chart's
 * whole width; vertical BarChart's geometry has narrowed the plot so the end labels fit there centred
 * (`resolveBarGeometry` `categoryLabels`). `fontSize` is the label size the renderer draws.
 *
 * Each label is centred on its category unless that would cross a bound; then it is pulled in just far enough to touch
 * it. LineChart's end points sit on the plot edges. It used to pass those edges, so "2021" began at its point although
 * the value-axis gutter left room to centre it (2026-12-24 Yajalal player OPS); now only a label the chart would cut
 * moves. Bars must not rely on the pull: with 28 narrow bands a pulled-in "12/19" stood over the
 * 12/18 bar (2026-12-19 Utilverse trend screen, QA round 30), so their geometry leaves the room instead.
 *
 * Which labels show: the smallest whole stride (both ends included) whose neighbours pass two checks. Their categories
 * keep the rhythm `resolveChartCategoryTicks` has used since 2026-11-06 — at least the widest label plus `spacing.sm`
 * apart — and their drawn boxes, after an end is pulled in, keep `spacing.xxs` apart. Spacing positions alone ignored
 * the pull: a pulled-in "11. 22." (about 49px wide) could reach into its neighbour. The box check is only that the
 * labels never touch, not a second rhythm: requiring 12px there would drop a season's eight months to four on a 300px
 * plot where the pulled-in "10월" sits 7px from "9월" (the 2026-11-06 request to show every month). When even the two
 * end labels cannot pass, only the first shows.
 *
 * Equal gaps come first: a stride that divides the span shows every label the same number of categories apart. Spreading
 * a count over a span it does not divide alternated the gaps, 28 days reading 11/22, 11/27, 12/3, 12/8, 12/14, 12/19
 * (5, 6, 5, 6, 5 days; 2026-12-19 Utilverse 「추세」 QA round 31), as if a day were missing. Only when no dividing stride
 * leaves more than the two ends (a span of 7 has no divisor but 1 and 7) is the spread count used, since four uneven
 * months say more than two.
 */
export function resolveChartCategoryLabels(categories: readonly string[], positions: readonly number[], bounds: readonly [number, number], fontSize: number = typography[chartRecipe.chrome.labelVariant].fontSize): readonly ChartCategoryLabel[] {
  if (positions.length !== categories.length) throw new RangeError(`Chart category labels have ${positions.length} positions for ${categories.length} categories`);
  const [start, end] = bounds;
  if (!categories.length || !(end > start)) return [];
  const widths = categories.map(label => estimateChartLabelWidth(label, fontSize));
  const room = end - start;
  const place = (index: number) => widths[index]! >= room ? start + room / 2 : Math.min(end - widths[index]! / 2, Math.max(start + widths[index]! / 2, positions[index]!));
  const label = (index: number): ChartCategoryLabel => ({ index, x: place(index) });
  const step = Math.max(...widths) + spacing.sm;
  // A hundredth of a pixel absorbs float error in positions that sit exactly a step or a gap apart.
  const clear = (ticks: readonly number[]) => ticks.every((index, k) => {
    if (k === 0) return true;
    const before = ticks[k - 1]!;
    return positions[index]! - positions[before]! + 0.01 >= step
      && place(index) - widths[index]! / 2 - (place(before) + widths[before]! / 2) + 0.01 >= spacing.xxs;
  });
  const intervals = categories.length - 1;
  for (let stride = 1; stride < intervals; stride += 1) {
    if (intervals % stride !== 0) continue;
    const ticks = Array.from({ length: intervals / stride + 1 }, (_, i) => i * stride);
    if (clear(ticks)) return ticks.map(label);
  }
  let tried = 0;
  for (let stride = 1; stride <= intervals; stride += 1) {
    const count = Math.floor(intervals / stride) + 1;
    if (count === tried) continue;
    tried = count;
    const ticks = Array.from({ length: count }, (_, i) => Math.round(i * intervals / (count - 1)));
    if (clear(ticks)) return ticks.map(label);
  }
  return [label(0)];
}

const SLIM_LABEL_CHARS = " .,:;'!|()[]/\\Ifijlrt‘’";
const REGULAR_LABEL_CHARS = "0123456789abcdeghknopqsuvxyz-\"*?`{}$_°·£¥–−";
const CAPITAL_LABEL_CHARS = "ABCDEFGHJKLNOPQRSTUVXYZw&+<=>~^#€";

/** The most one character of a label takes in the proportional fonts `chartRecipe.axis.labelAdvance` was measured on. */
function labelCharAdvance(char: string): number {
  const advance = chartRecipe.axis.labelAdvance;
  const code = char.codePointAt(0)!;
  if (SLIM_LABEL_CHARS.includes(char)) return advance.slim;
  if (REGULAR_LABEL_CHARS.includes(char)) return advance.regular;
  if (CAPITAL_LABEL_CHARS.includes(char)) return advance.capital;
  // What is left of ASCII is m, M, W, @ and %.
  if (code < 0x80 || "—…₩".includes(char)) return advance.full;
  if ((code >= 0xac00 && code <= 0xd7a3) || (code >= 0x3131 && code <= 0x318e)) return advance.hangul;
  if ((code >= 0x3000 && code <= 0x9fff) || (code >= 0xf900 && code <= 0xfaff) || (code >= 0xff01 && code <= 0xff60)) return advance.full;
  if (code > 0xffff || (code >= 0x2300 && code <= 0x23ff) || (code >= 0x2600 && code <= 0x2bff)) return advance.emoji;
  if ((code >= 0xc0 && code <= 0x24f) || (code >= 0x1e00 && code <= 0x1eff)) {
    // An accent sits over its letter, but can overhang a slim one (ť); a horn (ơ, ư) and the ď apostrophe stand beside it.
    const parts = char.normalize("NFD"), letter = parts[0]!;
    const beside = parts.includes("\u031b") || char === "ď" ? 0.1 : 0;
    if (letter !== char && letter.charCodeAt(0) < 0x80) return Math.max(advance.regular, labelCharAdvance(letter)) + beside;
  }
  return code <= 0xff ? advance.full : advance.other;
}

/**
 * Width an SVG chart label will take, from its characters and the label font size actually drawn. SVG text cannot be
 * measured before layout on Native, so both renderers reserve room from this one estimate. It is an upper bound: too
 * narrow cuts a label or lets two touch, too wide only leaves a few pixels. A profile may set the UI font to a
 * monospace face (`terminal`), whose space and full stop are as wide as its letters, so the wider of the two totals counts.
 */
export function estimateChartLabelWidth(label: string, fontSize: number): number {
  const { monospace } = chartRecipe.axis.labelAdvance;
  let proportional = 0, fixed = 0;
  for (const char of Array.from(label)) {
    const advance = labelCharAdvance(char);
    proportional += advance;
    fixed += char.codePointAt(0)! < 0x80 ? monospace : advance;
  }
  return Math.max(proportional, fixed) * fontSize;
}

/** Formatted value-axis labels a Cartesian geometry reserves its left gutter for. */
export type ChartValueLabels = Readonly<{
  format: (value: number) => string;
  /** The label font size the renderer draws, text scale included. */
  fontSize: number;
  /** Ticks the renderer labels instead of the geometry's own (LineChart `ticks`). */
  ticks?: readonly number[] | undefined;
}>;

/**
 * Left gutter for value labels that end `axis.labelGap` before the plot. A fixed 36px gutter cut a formatted label
 * such as "4,000원" to "000원" on iPhone (2026-12-08), so the gutter follows the widest label actually drawn.
 */
function valueAxisGutter(ticks: readonly number[], labels: ChartValueLabels): number {
  const widest = Math.max(0, ...(labels.ticks ?? ticks).map(tick => estimateChartLabelWidth(labels.format(tick), labels.fontSize)));
  return Math.ceil(widest) + chartRecipe.axis.labelGap;
}

/**
 * Right gutter for the value labels past horizontal bars (`showValues`): each value, or each stack's total. A fixed 48px
 * cut "1시간 30분" to "1시간 30" at the longest bar on iPhone (2026-12-14 Utilverse study-time QA), so the gutter follows
 * the widest label drawn, as `valueAxisGutter` does for the vertical axis.
 */
function barEndGutter(categories: readonly string[], series: readonly ChartSeries[], layout: ChartBarLayout, labels: Omit<ChartValueLabels, "ticks">): number {
  const drawn = layout === "stacked"
    ? categories.flatMap((_, i) => series.some(item => isChartNumber(item.values[i])) ? [series.reduce((sum, item) => sum + (isChartNumber(item.values[i]) ? item.values[i]! : 0), 0)] : [])
    : series.flatMap(item => item.values.filter(isChartNumber));
  const widest = Math.max(0, ...drawn.map(value => estimateChartLabelWidth(labels.format(value), labels.fontSize)));
  return drawn.length === 0 ? 0 : Math.ceil(widest) + chartRecipe.bar.valueGap;
}

/**
 * Left gutter for horizontal bars' category labels, which end `bar.categoryGap` before the plot. A fixed 72px left a
 * band of empty room beside "수학" and cut longer names (2026-12-16 Utilverse QA), so the gutter follows the widest label,
 * as `barEndGutter` does on the right. It stops at `bar.categoryMaxRatio` of the chart width so the bars keep the larger
 * part of it; a label longer than the room left is shortened with `fitChartLabel`.
 */
function categoryGutter(categories: readonly string[], width: number, labels: ChartCategoryLabels): number {
  if (categories.length === 0) return 0;
  const widest = Math.max(0, ...categories.map(label => estimateChartLabelWidth(label, labels.fontSize)));
  return Math.min(Math.ceil(widest) + chartRecipe.bar.categoryGap, Math.floor(width * chartRecipe.bar.categoryMaxRatio));
}

/**
 * The plot's left and right edges for vertical bars whose first and last category labels must sit centred on their bars
 * within the chart's whole width `[0, width]`. A reader takes a label for the bar right above it. When the end bands sat
 * half a narrow step inside the plot, the end labels were pulled inward past a whole bar: with 28 daily bars on an
 * iPhone "12/19" stood over the 12/18 bar, so its bubble ("12월 18일") read as a day off (2026-12-19 Utilverse trend
 * screen, QA round 30). The plot only gives up the room the end labels lack; seven wide bands give up nothing.
 *
 * The band centres are `left + step / 2` and `right - step / 2` with `step = (right - left) / n`, so each end depends on
 * the other; a few alternate passes settle both (each only moves its edge inward, by less each time).
 */
function centredEndLabelPlot(categories: readonly string[], left: number, right: number, width: number, labels: ChartCategoryLabels): readonly [number, number] {
  const n = categories.length;
  if (n === 0 || right <= left) return [left, right];
  const half = (label: string) => estimateChartLabelWidth(label, labels.fontSize) / 2;
  const first = half(categories[0]!), last = half(categories.at(-1)!);
  const a = 1 / (2 * n);
  for (let pass = 0; pass < 4; pass += 1) {
    if (left * (1 - a) + a * right < first) left = (first - a * right) / (1 - a);
    if (right * (1 - a) + a * left > width - last) right = (width - last - a * left) / (1 - a);
  }
  return right > left ? [left, right] : [left, left];
}

/**
 * `label` as drawn in `maxWidth`: whole when the estimate fits, otherwise cut at a character and ended with an ellipsis.
 * SVG text has no line clamp on Native, so a too-long category label would run under the plot. The full label stays in
 * the chart's accessible description.
 */
export function fitChartLabel(label: string, fontSize: number, maxWidth: number): string {
  if (estimateChartLabelWidth(label, fontSize) <= maxWidth) return label;
  const chars = Array.from(label);
  const cut = (kept: number) => chars.slice(0, kept).join("").trimEnd() + "\u2026";
  let kept = chars.length - 1;
  while (kept > 0 && estimateChartLabelWidth(cut(kept), fontSize) > maxWidth) kept -= 1;
  return cut(kept);
}

export type ChartPlot = Readonly<{ index: number; seriesIndex: number; x: number; y: number; value: number }>;

// The ring of a focused point at the edge of the plot must fit inside the drawing, which clips (2026-12-23: the last
// point's ring was cut at the right).
const FOCUS_HALO_RADIUS = 9;

export const chartRecipe = {
  summary: { gap: spacing.sm, labelVariant: "caption", valueVariant: "title", compactValueVariant: "bodyLarge" } as const,
  heights: { sparkline: 28, compact: 128, regular: 180, tall: 240 },
  insets: {
    plot: { top: spacing.lg, right: FOCUS_HALO_RADIUS, bottom: FOCUS_HALO_RADIUS, left: FOCUS_HALO_RADIUS },
    // `left` is the margin outside the value labels; the geometry adds the label gutter from `ChartValueLabels`.
    axis: { top: spacing.md, right: FOCUS_HALO_RADIUS, bottom: spacing.lg, left: spacing.xs },
  },
  /**
   * Value-axis labels end `labelGap` before the plot edge. `labelAdvance` is the em width per character class used to
   * size label room, in em so profile typography and text scale carry into the estimate. Each value is the widest glyph
   * of its class, rounded up, in the regular and medium weights of Pretendard and the fonts drawn without it: SF at 11pt,
   * Apple SD Gothic Neo, Noto Sans CJK KR, Helvetica and Arial (font files read 2026-12-24). One 7/11 for Latin and one
   * 12/11 for the rest counted a space and a Hangul syllable a quarter to twice too wide, which pushed an uncut
   * "2021년 정규시즌 전체" 14px off its point, yet counted W, m and % too narrow. `other` keeps the 12/11 for scripts not
   * listed; `monospace` covers Menlo and SF Mono.
   */
  axis: { labelGap: 6, labelAdvance: { slim: 0.41, regular: 0.67, capital: 0.83, full: 1.03, hangul: 0.92, emoji: 1.37, other: 12 / 11, monospace: 0.62 } },
  line: { strokeWidth: 2.4, contextStrokeWidth: 1.5, contextPointRadius: 3.5, dash: [5, 4] as const, lowSampleRadius: 3.5, lowSampleStrokeWidth: 1.5, pointRadius: 4.5, focusHaloRadius: FOCUS_HALO_RADIUS, focusHaloOpacity: 0.25, missingDash: [1, 5] as const, missingOpacity: 0.55 },
  area: { topOpacity: 0.32, bottomOpacity: 0 },
  /**
   * `valueGap`: from a horizontal bar's end to its `showValues` label (the 4px both renderers drew). `categoryGap`: from
   * a horizontal bar's category label to the plot (the 8px both renderers drew). `categoryMaxRatio`: the most of the
   * chart width the category label gutter may take, so a long name is shortened instead of squeezing the bars.
   */
  // `stackGap`: the split between the pieces of one stack, taken from the inner piece so the stack keeps its length.
  bar: { stackGap: 1, radius: radius.sm / 2, maxWidth: 28, bandPadding: 0.36, groupGap: 2, restOpacity: 0.4, valueGap: 4, categoryGap: spacing.sm, categoryMaxRatio: 1 / 3 },
  pie: { donutRatio: 0.62, padAngle: 0.012, minLabelPercent: 4 },
  radar: { levels: 4, strokeWidth: 2, fillOpacity: 0.22, labelOffset: spacing.sm, minRadiusRatio: 0.6, valueLine: 14 },
  scatter: { radius: 5, focusRadius: 8 },
  sparkline: { width: 72, height: 28, strokeWidth: 1.8, padding: 2 },
  cursor: { strokeWidth: stroke.subtle, dash: [2, 3] as const },
  reference: { dash: [2, 4] as const },
  /**
   * ChartLegend geometry shared by both renderers. `itemGap` separates swatch, label and value inside one entry;
   * `inline` puts `columnGap` between entries and `rowGap` between wrapped lines. The values are the ones Web already
   * drew for its passive legend, now also used by Native.
   */
  legend: {
    swatch: { size: 10, radius: 3 },
    itemGap: spacing.xs,
    dimmedOpacity: 0.5,
    layouts: {
      stack: { rowGap: spacing.xxs, rowMinHeight: 32 },
      inline: { rowGap: spacing.xxs, columnGap: spacing.md },
    },
  },
  chrome: datavizChromeTokens,
  defaults: { tone: "dataviz" },
  /** `tone="brand"`: the brand content ink, the colour HJM already uses for brand marks on the canvas (Rating stars). */
  brandSeries: semanticColors.content.brand,
} as const satisfies Readonly<{ defaults: Readonly<{ tone: ChartTone }>; brandSeries: ColorReference }> & Record<string, unknown>;

export function validateChartLegendLayout(value: unknown): asserts value is ChartLegendLayout {
  if (value !== "stack" && value !== "inline") throw new TypeError(`Unsupported ChartLegend layout: ${String(value)}`);
}

// ---------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------

export function validateChartSeries(categories: readonly string[], series: readonly ChartSeries[]): void {
  if (series.length === 0) throw new TypeError("Chart needs at least one series");
  const ids = new Set<string>();
  for (const item of series) {
    if (!item.id.trim()) throw new TypeError("Chart series id must not be empty");
    if (ids.has(item.id)) throw new TypeError(`Duplicate chart series id: ${item.id}`);
    ids.add(item.id);
    if (!item.label.trim()) throw new TypeError(`Chart series "${item.id}" label must not be empty`);
    if (item.values.length !== categories.length) {
      throw new RangeError(`Chart series "${item.id}" has ${item.values.length} values for ${categories.length} categories`);
    }
    if (item.lowSample && item.lowSample.length !== item.values.length) {
      throw new RangeError(`Chart series "${item.id}" has ${item.lowSample.length} lowSample flags for ${item.values.length} values`);
    }
  }
}

export const isChartNumber = (value: ChartValue | undefined): value is number => typeof value === "number" && Number.isFinite(value);

// ---------------------------------------------------------------------------------------------
// Scales and ticks
// ---------------------------------------------------------------------------------------------

/**
 * "Nice" step (1, 2, 2.5, 5 × 10^n) so axis labels read like 0/25/50 rather than 0/23.7/47.4. With `whole`, only
 * whole-number steps qualify: counts and won amounts cannot sit on 0.5 or 2.5 (2026-12-08, an all-zero spend chart
 * labelled 0.5원 steps).
 */
export function niceStep(span: number, count: number, whole = false): number {
  if (!(span > 0) || count < 1) return 1;
  const raw = span / count, power = 10 ** Math.floor(Math.log10(raw)), ratio = raw / power;
  const nice = [1, 2, 2.5, 5, 10].find(n => ratio <= n && (!whole || Number.isInteger(n * power)));
  // Below 1 no whole step is nicer than 1 itself.
  return nice === undefined ? 1 : nice * power;
}

/** Ticks on nice steps inside [min, max]; `whole` keeps them on whole numbers for whole-number data. */
export function niceTicks(min: number, max: number, count = 4, whole = false): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const step = niceStep(max - min, count, whole), start = Math.ceil(min / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let tick = start; tick <= max + step * 1e-9; tick += step) ticks.push(Number(tick.toPrecision(12)));
  return ticks;
}

export type ChartDomainOptions = Readonly<{ domain?: readonly [number, number] | undefined; includeZero?: boolean | undefined; nice?: boolean | undefined; padding?: number | undefined }>;
/**
 * Value domain. Lines zoom to the observed range (stock charts) unless `includeZero`; bars always
 * include zero so heights compare honestly. `padding` widens a flat series so it is not drawn on an edge.
 * `nice` rounds the ends out to the ticks; vertical bars and stacked areas do so by default.
 */
export function resolveChartDomain(values: readonly ChartValue[], { domain, includeZero = false, nice = false, padding = 0 }: ChartDomainOptions = {}): readonly [number, number] {
  if (domain) return domain;
  const observed = values.filter(isChartNumber);
  if (!observed.length) return [0, 1];
  let min = Math.min(...observed), max = Math.max(...observed);
  const nonNegative = min >= 0, whole = hasWholeValues(observed);
  if (includeZero) { min = Math.min(0, min); max = Math.max(0, max); }
  if (min === max) {
    // A flat series is widened off the edge, but never below zero for non-negative data and by whole units for
    // whole-number data: an all-zero spend chart drew −1원…1원 (2026-12-08). All zeros now give [0, 1].
    const spread = Math.abs(min) * 0.1 || 1, pad = whole ? Math.ceil(spread) : spread;
    min = nonNegative ? Math.max(0, min - pad) : min - pad; max += pad;
  }
  if (padding > 0) { const pad = (max - min) * padding; if (!(includeZero && min === 0)) min -= pad; max += pad; }
  return nice ? roundDomainToTicks(min, max, whole) : [min, max];
}

/**
 * Widens a domain so both ends sit on its own ticks (`niceTicks` with the same count). Widening can move the span past
 * the next nice step (−10.5…29.5 rounds to −20…30, whose ticks are 20 apart), so it repeats until the step holds.
 */
function roundDomainToTicks(min: number, max: number, whole: boolean): readonly [number, number] {
  // The tolerance and precision match niceTicks: 0.3 / 0.1 is 2.9999…, and must not gain a step.
  const end = (value: number, step: number, round: (steps: number) => number, slack: number) => Number((round(value / step + slack) * step).toPrecision(12)) || 0;
  let step = niceStep(max - min, 4, whole);
  for (;;) {
    const low = end(min, step, Math.floor, 1e-9), high = end(max, step, Math.ceil, -1e-9), next = niceStep(high - low, 4, whole);
    if (next <= step) return [low, high];
    step = next;
  }
}

/** Whether ticks between these observations must stay whole (counts, won amounts). No observation counts as whole. */
function hasWholeValues(values: readonly ChartValue[]): boolean {
  return values.filter(isChartNumber).every(Number.isInteger);
}

/** Linear scale from value domain to pixel range; `invert` puts the minimum at the top (ranks, ERA). */
export function scaleLinear(domain: readonly [number, number], range: readonly [number, number], invert = false): (value: number) => number {
  const [d0, d1] = domain, [r0, r1] = invert ? [range[1], range[0]] : range, span = d1 - d0;
  return value => span === 0 ? (r0 + r1) / 2 : r0 + (value - d0) / span * (r1 - r0);
}

export type ChartBand = Readonly<{ step: number; bandwidth: number; start(index: number): number; center(index: number): number }>;
export function scaleBand(count: number, range: readonly [number, number], padding: number = chartRecipe.bar.bandPadding): ChartBand {
  const length = range[1] - range[0], step = count > 0 ? length / count : 0, bandwidth = step * (1 - padding);
  return { step, bandwidth, start: index => range[0] + index * step + (step - bandwidth) / 2, center: index => range[0] + index * step + step / 2 };
}

/** Evenly spaced x positions for line/area categories (first and last on the plot edges). */
export function pointPositions(count: number, range: readonly [number, number]): number[] {
  if (count <= 1) return [Math.round((range[0] + range[1]) / 2)];
  const step = (range[1] - range[0]) / (count - 1);
  return Array.from({ length: count }, (_, i) => range[0] + i * step);
}

// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------

const fixed = (value: number) => Number(value.toFixed(2));
type XY = Readonly<{ x: number; y: number }>;

/** Monotone-X cubic (Fritsch–Carlson): smooth without overshooting the data, like d3.curveMonotoneX. */
function monotoneTangents(points: readonly XY[]): number[] {
  const n = points.length, slopes: number[] = [], tangents: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) slopes.push((points[i + 1]!.y - points[i]!.y) / ((points[i + 1]!.x - points[i]!.x) || 1));
  tangents[0] = slopes[0] ?? 0; tangents[n - 1] = slopes[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) tangents[i] = slopes[i - 1]! * slopes[i]! <= 0 ? 0 : (slopes[i - 1]! + slopes[i]!) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) { tangents[i] = 0; tangents[i + 1] = 0; continue; }
    const a = tangents[i]! / slopes[i]!, b = tangents[i + 1]! / slopes[i]!, h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); tangents[i] = t * a * slopes[i]!; tangents[i + 1] = t * b * slopes[i]!; }
  }
  return tangents;
}

export function linePath(points: readonly XY[], curve: ChartCurve = "linear"): string {
  if (!points.length) return "";
  const head = `M${fixed(points[0]!.x)},${fixed(points[0]!.y)}`;
  if (points.length === 1) return head;
  if (curve === "step") return head + points.slice(1).map((p, i) => `H${fixed((points[i]!.x + p.x) / 2)}V${fixed(p.y)}H${fixed(p.x)}`).join("");
  if (curve === "monotone" && points.length > 2) {
    const t = monotoneTangents(points);
    return head + points.slice(1).map((p, i) => {
      const a = points[i]!, dx = (p.x - a.x) / 3;
      return `C${fixed(a.x + dx)},${fixed(a.y + dx * t[i]!)} ${fixed(p.x - dx)},${fixed(p.y - dx * t[i + 1]!)} ${fixed(p.x)},${fixed(p.y)}`;
    }).join("");
  }
  return head + points.slice(1).map(p => `L${fixed(p.x)},${fixed(p.y)}`).join("");
}

/** Closed area under a line down to `floor` (or between two edges for stacked areas via `lower`). */
export function areaPath(points: readonly XY[], floor: number, curve: ChartCurve = "linear", lower?: readonly XY[]): string {
  if (points.length < 2) return "";
  const top = linePath(points, curve);
  if (lower && lower.length === points.length) {
    const back = linePath([...lower].reverse(), curve).replace(/^M/, "L");
    return `${top}${back}Z`;
  }
  return `${top}L${fixed(points.at(-1)!.x)},${fixed(floor)}L${fixed(points[0]!.x)},${fixed(floor)}Z`;
}

/** Splits a series at missing values: a skipped month is a gap, never an interpolated trend. */
export function splitSegments<T extends { value: number } | null>(plots: readonly T[]): Exclude<T, null>[][] {
  const segments: Exclude<T, null>[][] = [];
  let current: Exclude<T, null>[] = [];
  for (const plot of plots) {
    if (plot === null) { if (current.length) segments.push(current); current = []; continue; }
    current.push(plot as Exclude<T, null>);
  }
  if (current.length) segments.push(current);
  return segments;
}

// ---------------------------------------------------------------------------------------------
// Cartesian: line / area
// ---------------------------------------------------------------------------------------------

export type LineGeometryInput = Readonly<{
  categories: readonly string[];
  series: readonly ChartSeries[];
  width: number;
  height: number;
  insets?: ChartInsets;
  invert?: boolean;
  stacked?: boolean;
  /** Value-axis labels to reserve room for; `insets.left` is then the margin outside them. */
  valueLabels?: ChartValueLabels | undefined;
} & ChartDomainOptions>;

export type LineGeometry = Readonly<{
  plot: Readonly<{ left: number; right: number; top: number; bottom: number }>;
  domain: readonly [number, number];
  ticks: readonly number[];
  xs: readonly number[];
  y(value: number): number;
  /** Per series, per category: the plotted point or null for a gap. */
  plots: readonly (readonly (ChartPlot | null)[])[];
  /** Stacked areas: the lower edge per series (previous cumulative). */
  lower: readonly (readonly (ChartPlot | null)[])[] | null;
  /** Per series, per category: `lowSample` observations (absent from `plots`), clamped into the plot. */
  lowSample: readonly (readonly (ChartPlot | null)[])[];
  /** Series indices in paint order: `context` lines first, so `primary` lines sit on top. */
  paintOrder: readonly number[];
}>;

export function resolveLineGeometry({ categories, series, width, height, insets = chartRecipe.insets.plot, invert = false, stacked = false, valueLabels, ...domainOptions }: LineGeometryInput): LineGeometry {
  validateChartSeries(categories, series);
  const totals = stacked ? stackValues(series) : null;
  // A stacked total has no single observation to set apart, so stacked charts plot every value on the line.
  const isLowSample = (item: ChartSeries, i: number) => !stacked && item.lowSample?.[i] === true;
  const domainValues = totals ? totals.flatMap(row => row.map(cell => cell?.[1] ?? null)) : series.flatMap(item => item.values.map((value, i) => isLowSample(item, i) ? null : value));
  // A stack is read from zero up, like a bar, so it starts at zero and ends on a tick. `??`, not a spread default: the
  // native chart passes `includeZero: undefined`, which overwrote the default and cut the bottom off its stacked areas.
  const domain = resolveChartDomain(domainValues, { ...domainOptions, includeZero: domainOptions.includeZero ?? stacked, nice: domainOptions.nice ?? stacked });
  // Domain and ticks do not depend on the plot box, so the label gutter is known before the plot is laid out.
  const ticks = niceTicks(domain[0], domain[1], 4, hasWholeValues(domainValues));
  const plot = { left: insets.left + (valueLabels ? valueAxisGutter(ticks, valueLabels) : 0), right: width - insets.right, top: insets.top, bottom: height - insets.bottom };
  const y = scaleLinear(domain, [plot.bottom, plot.top], invert);
  const xs = pointPositions(categories.length, [plot.left, plot.right]);
  const plots = series.map((item, s) => item.values.map((value, i) => {
    const top = totals ? totals[s]![i]?.[1] : value;
    return isChartNumber(value) && isChartNumber(top) && !isLowSample(item, i) ? { index: i, seriesIndex: s, x: xs[i]!, y: y(top), value } : null;
  }));
  const lowSample = series.map((item, s) => item.values.map((value, i) =>
    isChartNumber(value) && isLowSample(item, i) ? { index: i, seriesIndex: s, x: xs[i]!, y: Math.min(plot.bottom, Math.max(plot.top, y(value))), value } : null));
  const lower = totals ? series.map((_, s) => categories.map((__, i) => { const cell = totals[s]![i]; return cell ? { index: i, seriesIndex: s, x: xs[i]!, y: y(cell[0]), value: cell[0] } : null; })) : null;
  const paintOrder = series.map((_, s) => s).sort((a, b) => Number(series[a]!.emphasis !== "context") - Number(series[b]!.emphasis !== "context"));
  return { plot, domain, ticks, xs, y, plots, lower, lowSample, paintOrder };
}

/** Cumulative [lower, upper] per series per category; missing values do not add to the stack. */
export function stackValues(series: readonly ChartSeries[]): (readonly [number, number] | null)[][] {
  const length = series[0]?.values.length ?? 0, positive = new Array<number>(length).fill(0), negative = new Array<number>(length).fill(0);
  return series.map(item => item.values.map((value, i) => {
    if (!isChartNumber(value)) return null;
    const base = value >= 0 ? positive[i]! : negative[i]!, top = base + value;
    if (value >= 0) positive[i] = top; else negative[i] = top;
    return [base, top] as const;
  }));
}

// ---------------------------------------------------------------------------------------------
// Cartesian: bars
// ---------------------------------------------------------------------------------------------

export type ChartBar = Readonly<{
  index: number; seriesIndex: number; value: number; x: number; y: number; width: number; height: number;
  /** Stacked: only the piece that ends its stack, per direction from zero. Grouped bars always end themselves. */
  outerEnd: boolean;
}>;
export type BarGeometryInput = Readonly<{
  categories: readonly string[];
  series: readonly ChartSeries[];
  width: number;
  height: number;
  insets?: ChartInsets;
  orientation?: ChartOrientation;
  layout?: ChartBarLayout;
  /** Vertical bars: value-axis labels to reserve room for; `insets.left` is then the margin outside them. */
  valueLabels?: ChartValueLabels | undefined;
  /**
   * Horizontal bars with `showValues`: the labels drawn `chartRecipe.bar.valueGap` past each bar's end (each value, or
   * each stack's total when stacked). The right gutter follows the widest one; `insets.right` is the margin outside it.
   * Vertical grouped bars: the labels drawn centred `chartRecipe.bar.valueGap` above each bar. They take no room; the
   * result says in `valueLabelsFit` whether to draw them.
   */
  barValueLabels?: Omit<ChartValueLabels, "ticks"> | undefined;
  /**
   * Horizontal bars: the category labels drawn `chartRecipe.bar.categoryGap` before the plot. The left gutter follows
   * the widest one up to `chartRecipe.bar.categoryMaxRatio` of `width`; `insets.left` is the margin outside it.
   * Vertical bars: the labels drawn under the bars. The plot narrows just enough that the first and last can be centred
   * on their bars inside `[0, width]`; draw them with `resolveChartCategoryLabels(…, [0, width], …)`.
   */
  categoryLabels?: ChartCategoryLabels | undefined;
} & ChartDomainOptions>;
/** Category labels a horizontal bar geometry reserves its left gutter for. */
export type ChartCategoryLabels = Readonly<{
  /** The label font size the renderer draws, text scale included. */
  fontSize: number;
}>;
export type BarGeometry = Readonly<{
  plot: Readonly<{ left: number; right: number; top: number; bottom: number }>;
  domain: readonly [number, number];
  ticks: readonly number[];
  bars: readonly ChartBar[];
  /** Category band centers along the category axis (x for vertical, y for horizontal). */
  centers: readonly number[];
  /** Horizontal bars with `categoryLabels`: the width a category label may take; draw it through `fitChartLabel`. 0 otherwise. */
  categoryLabelWidth: number;
  /**
   * False when the `barValueLabels` of vertical grouped bars with two or more series would lie on another bar or on each
   * other: draw none of them then. Always true for one series, stacked and horizontal bars.
   */
  valueLabelsFit: boolean;
  value(value: number): number;
}>;

/**
 * Whether every value above vertical grouped bars stays clear of the other bars and values. One answer for the whole
 * chart: dropping only the crossing ones would read as missing data (2026-12-24: "60점" lay on the taller bar beside it).
 */
function groupedValueLabelsFit(bars: readonly ChartBar[], labels: Omit<ChartValueLabels, "ticks">): boolean {
  const boxes = bars.map(bar => {
    const half = estimateChartLabelWidth(labels.format(bar.value), labels.fontSize) / 2, center = bar.x + bar.width / 2;
    return { x: center - half, y: bar.y - chartRecipe.bar.valueGap - labels.fontSize, width: half * 2, height: labels.fontSize };
  });
  type Box = Pick<ChartBar, "x" | "y" | "width" | "height">;
  const overlaps = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  return boxes.every((box, i) => bars.every((bar, j) => i === j || (!overlaps(box, bar) && !overlaps(box, boxes[j]!))));
}

export function resolveBarGeometry({ categories, series, width, height, insets = chartRecipe.insets.plot, orientation = "vertical", layout = "grouped", valueLabels, barValueLabels, categoryLabels, ...domainOptions }: BarGeometryInput): BarGeometry {
  validateChartSeries(categories, series);
  const stacks = layout === "stacked" ? stackValues(series) : null;
  const values = stacks ? stacks.flatMap(row => row.flatMap(cell => cell ? [cell[0], cell[1]] : [])) : series.flatMap(item => item.values);
  const vertical = orientation === "vertical";
  // Vertical bars end on a tick: a stack of 39 passed its top grid line at 30 (2026-12-23 screen review). Horizontal bars
  // draw no tick labels, so rounding would only shorten them (a longest bar of 41 would fill 68% of a 0–60 domain).
  const domain = resolveChartDomain(values, { ...domainOptions, includeZero: domainOptions.includeZero ?? true, nice: domainOptions.nice ?? vertical });
  const ticks = niceTicks(domain[0], domain[1], 4, hasWholeValues(values));
  // Left of the plot: value labels for vertical bars, category labels for horizontal ones.
  const gutter = vertical
    ? (valueLabels ? valueAxisGutter(ticks, valueLabels) : 0)
    : (categoryLabels ? categoryGutter(categories, width, categoryLabels) : 0);
  const endGutter = !vertical && barValueLabels ? barEndGutter(categories, series, layout, barValueLabels) : 0;
  const [left, right] = vertical && categoryLabels
    ? centredEndLabelPlot(categories, insets.left + gutter, width - insets.right - endGutter, width, categoryLabels)
    : [insets.left + gutter, width - insets.right - endGutter];
  const plot = { left, right, top: insets.top, bottom: height - insets.bottom };
  const valueScale = vertical ? scaleLinear(domain, [plot.bottom, plot.top]) : scaleLinear(domain, [plot.left, plot.right]);
  const band = scaleBand(categories.length, vertical ? [plot.left, plot.right] : [plot.top, plot.bottom]);
  const thickness = Math.min(chartRecipe.bar.maxWidth * (layout === "grouped" ? series.length : 1), band.bandwidth);
  const each = layout === "grouped" ? Math.max(1, (thickness - chartRecipe.bar.groupGap * (series.length - 1)) / series.length) : thickness;
  const bars: ChartBar[] = [];
  // A bar's length is its value. A non-zero value keeps at least 1px so a tiny one stays visible, but a zero has no
  // length: the old 1px floor for every value drew a coloured line for each zero, on the baseline of an empty day and
  // on top of a stack under its zero series (2026-12-19 Utilverse trend screen). The zero bar stays in `bars` with no
  // length, so it is still focused, labelled by `showValues` and grows from the baseline when its value changes.
  const length = (value: number, a: number, b: number) => value === 0 ? 0 : Math.max(1, Math.abs(a - b));
  // Zero pieces draw nothing, so they never end a stack.
  const endsStack = (value: number, s: number, i: number) => value !== 0 && !series.slice(s + 1).some(({ values }) => {
    const next = values[i];
    return isChartNumber(next) && next !== 0 && next > 0 === value > 0;
  });
  series.forEach((item, s) => item.values.forEach((value, i) => {
    if (!isChartNumber(value)) return;
    const [from, to] = stacks ? stacks[s]![i]! : [0, value];
    const a = valueScale(from), b = valueScale(to);
    const offset = band.center(i) - thickness / 2 + (layout === "grouped" ? s * (each + chartRecipe.bar.groupGap) : 0);
    const outerEnd = !stacks || endsStack(value, s, i);
    const full = length(value, a, b);
    const drawn = outerEnd || value === 0 ? full : Math.max(1, full - chartRecipe.bar.stackGap);
    // The gap comes off the end away from zero; that end is the box's start for a rising vertical or a negative horizontal bar.
    const start = Math.min(a, b) + (vertical === value > 0 ? full - drawn : 0);
    bars.push(vertical
      ? { index: i, seriesIndex: s, value, x: offset, y: start, width: each, height: drawn, outerEnd }
      : { index: i, seriesIndex: s, value, x: start, y: offset, width: drawn, height: each, outerEnd });
  }));
  const categoryLabelWidth = !vertical && categoryLabels ? Math.max(0, gutter - chartRecipe.bar.categoryGap) : 0;
  const valueLabelsFit = !vertical || layout === "stacked" || series.length < 2 || !barValueLabels || groupedValueLabelsFit(bars, barValueLabels);
  return { plot, domain, ticks, bars, centers: categories.map((_, i) => band.center(i)), categoryLabelWidth, valueLabelsFit, value: valueScale };
}

/**
 * SVG path of one bar. A grouped bar rounds all four corners; a stack is one bar, so only the piece at its outer end is
 * rounded, on the two corners away from zero. The radius never passes half of either side.
 */
export function chartBarPath(
  { x, y, width, height }: Readonly<{ x: number; y: number; width: number; height: number }>,
  { radius: requested, vertical, layout, outerEnd, negative }: Readonly<{ radius: number; vertical: boolean; layout: ChartBarLayout; outerEnd: boolean; negative: boolean }>,
): string {
  const r = Math.max(0, Math.min(requested, width / 2, height / 2));
  const all = layout === "grouped";
  const end = !all && outerEnd;
  const topEnd = vertical ? !negative : null;
  const rightEnd = vertical ? null : !negative;
  const topLeft = all || (end && (topEnd === true || rightEnd === false)) ? r : 0;
  const topRight = all || (end && (topEnd === true || rightEnd === true)) ? r : 0;
  const bottomRight = all || (end && (topEnd === false || rightEnd === true)) ? r : 0;
  const bottomLeft = all || (end && (topEnd === false || rightEnd === false)) ? r : 0;
  const corner = (size: number, toX: number, toY: number) => size > 0 ? `A${size} ${size} 0 0 1 ${toX} ${toY}` : "";
  return `M${x + topLeft} ${y}H${x + width - topRight}${corner(topRight, x + width, y + topRight)}`
    + `V${y + height - bottomRight}${corner(bottomRight, x + width - bottomRight, y + height)}`
    + `H${x + bottomLeft}${corner(bottomLeft, x, y + height - bottomLeft)}V${y + topLeft}${corner(topLeft, x + topLeft, y)}Z`;
}

// ---------------------------------------------------------------------------------------------
// Polar: pie / donut / radar
// ---------------------------------------------------------------------------------------------

export type PieSlice = Readonly<{ index: number; value: number; percent: number; startAngle: number; endAngle: number; path: string; centroid: XY }>;
const polar = (cx: number, cy: number, r: number, angle: number): XY => ({ x: cx + r * Math.sin(angle), y: cy - r * Math.cos(angle) });

/** Annular sector from 12 o'clock clockwise. `innerRadius` 0 draws a pie wedge. */
export function arcPath(cx: number, cy: number, outerRadius: number, innerRadius: number, startAngle: number, endAngle: number): string {
  const sweep = endAngle - startAngle;
  if (sweep >= Math.PI * 2 - 1e-6) {
    // A full circle cannot be one arc command; draw two halves.
    const mid = startAngle + Math.PI;
    return arcPath(cx, cy, outerRadius, innerRadius, startAngle, mid) + arcPath(cx, cy, outerRadius, innerRadius, mid, endAngle);
  }
  const large = sweep > Math.PI ? 1 : 0;
  const o0 = polar(cx, cy, outerRadius, startAngle), o1 = polar(cx, cy, outerRadius, endAngle);
  if (innerRadius <= 0) return `M${fixed(cx)},${fixed(cy)}L${fixed(o0.x)},${fixed(o0.y)}A${fixed(outerRadius)},${fixed(outerRadius)} 0 ${large} 1 ${fixed(o1.x)},${fixed(o1.y)}Z`;
  const i1 = polar(cx, cy, innerRadius, endAngle), i0 = polar(cx, cy, innerRadius, startAngle);
  return `M${fixed(o0.x)},${fixed(o0.y)}A${fixed(outerRadius)},${fixed(outerRadius)} 0 ${large} 1 ${fixed(o1.x)},${fixed(o1.y)}L${fixed(i1.x)},${fixed(i1.y)}A${fixed(innerRadius)},${fixed(innerRadius)} 0 ${large} 0 ${fixed(i0.x)},${fixed(i0.y)}Z`;
}

/** Negative and missing values are excluded: a share of a whole cannot be negative. */
export function resolvePieGeometry(values: readonly ChartValue[], { cx, cy, radius: outer, innerRadius = 0, padAngle = chartRecipe.pie.padAngle }: Readonly<{ cx: number; cy: number; radius: number; innerRadius?: number; padAngle?: number }>): PieSlice[] {
  const total = values.reduce<number>((sum, value) => sum + (isChartNumber(value) && value > 0 ? value : 0), 0);
  if (total <= 0) return [];
  let angle = 0;
  const slices: PieSlice[] = [];
  values.forEach((value, index) => {
    if (!isChartNumber(value) || value <= 0) return;
    const sweep = value / total * Math.PI * 2, pad = slices.length || sweep < Math.PI * 2 ? Math.min(padAngle, sweep / 4) : 0;
    const start = angle + pad / 2, end = angle + sweep - pad / 2, mid = (start + end) / 2;
    slices.push({ index, value, percent: value / total * 100, startAngle: start, endAngle: end, path: arcPath(cx, cy, outer, innerRadius, start, end), centroid: polar(cx, cy, innerRadius > 0 ? (outer + innerRadius) / 2 : outer * 0.62, mid) });
    angle += sweep;
  });
  return slices;
}

/** `drawnLabel` is `label`, shortened when `axisLabels` leaves it no room. */
export type RadarAxis = Readonly<{ index: number; label: string; drawnLabel: string; angle: number; end: XY; labelAt: XY; anchor: "start" | "middle" | "end" }>;
export type RadarGeometry = Readonly<{ axes: readonly RadarAxis[]; rings: readonly string[]; polygons: readonly Readonly<{ seriesIndex: number; path: string; points: readonly (XY & { index: number; value: number | null })[] }>[] }>;
/**
 * Radar (spider) chart. All axes share one domain (0..max by default) because the products'
 * ratings are on one 0–100 scale; per-axis scales would make the polygon area meaningless.
 *
 * `axisLabels` keeps the labels inside a drawing `width` wide (the width the chart is given, not the polygon's square): `radius` shrinks until each axis name (and its line in
 * `values`) fits beside the polygon, down to `chartRecipe.radar.minRadiusRatio` of it, and a name still too long is cut.
 * `values` are drawn `chartRecipe.radar.valueLine` under the name; the name over the top axis moves up by that much, or its
 * value would lie on the polygon.
 */
export function resolveRadarGeometry({ categories, series, cx, cy, radius, domain, levels = chartRecipe.radar.levels, labelOffset = chartRecipe.radar.labelOffset, axisLabels }: Readonly<{ categories: readonly string[]; series: readonly ChartSeries[]; cx: number; cy: number; radius: number; domain?: readonly [number, number]; levels?: number; labelOffset?: number; axisLabels?: Readonly<{ width: number; fontSize: number; values?: readonly string[] }> | undefined }>): RadarGeometry {
  validateChartSeries(categories, series);
  if (categories.length < 3) throw new RangeError("Radar chart needs at least three axes");
  const [min, max] = domain ?? [0, Math.max(...series.flatMap(item => item.values.filter(isChartNumber)), 1)];
  const step = Math.PI * 2 / categories.length;
  const anchorOf = (sin: number) => Math.abs(sin) < 0.2 ? "middle" as const : sin > 0 ? "start" as const : "end" as const;
  // From the centre to the edge the label grows towards; a centred label has to clear the nearer edge.
  const roomOf = (sin: number, width: number) => anchorOf(sin) === "middle" ? Math.min(cx, width - cx) : sin > 0 ? width - cx : cx;
  let outer = radius;
  if (axisLabels) {
    const { width, fontSize, values } = axisLabels;
    categories.forEach((label, index) => {
      const sin = Math.sin(index * step), reach = Math.abs(sin);
      if (reach < 1e-6) return;
      const drawn = Math.max(estimateChartLabelWidth(label, fontSize), estimateChartLabelWidth(values?.[index] ?? "", fontSize));
      const beside = anchorOf(sin) === "middle" ? drawn / 2 : drawn;
      outer = Math.min(outer, (roomOf(sin, width) - beside) / reach - labelOffset);
    });
    outer = Math.max(outer, radius * chartRecipe.radar.minRadiusRatio);
  }
  const axes = categories.map((label, index) => {
    const angle = index * step, end = polar(cx, cy, outer, angle), labelAt = polar(cx, cy, outer + labelOffset, angle);
    const sin = Math.sin(angle), anchor = anchorOf(sin);
    // The hundredth absorbs rounding: the label that set the radius fills its room exactly.
    const room = axisLabels ? (roomOf(sin, axisLabels.width) - Math.abs(sin) * (outer + labelOffset)) * (anchor === "middle" ? 2 : 1) + 0.01 : 0;
    const lift = axisLabels?.values && anchor === "middle" && Math.cos(angle) > 0 ? chartRecipe.radar.valueLine : 0;
    return { index, label, drawnLabel: axisLabels ? fitChartLabel(label, axisLabels.fontSize, room) : label, angle, end, labelAt: { x: labelAt.x, y: labelAt.y - lift }, anchor };
  });
  const rings = Array.from({ length: levels }, (_, level) => {
    const r = outer * (level + 1) / levels;
    return axes.map((axis, i) => { const p = polar(cx, cy, r, axis.angle); return `${i ? "L" : "M"}${fixed(p.x)},${fixed(p.y)}`; }).join("") + "Z";
  });
  const polygons = series.map((item, seriesIndex) => {
    const points = axes.map(axis => {
      const value = item.values[axis.index] ?? null;
      const ratio = isChartNumber(value) ? Math.max(0, Math.min(1, (value - min) / ((max - min) || 1))) : 0;
      return { ...polar(cx, cy, outer * ratio, axis.angle), index: axis.index, value: isChartNumber(value) ? value : null };
    });
    return { seriesIndex, points, path: points.map((p, i) => `${i ? "L" : "M"}${fixed(p.x)},${fixed(p.y)}`).join("") + "Z" };
  });
  return { axes, rings, polygons };
}

// ---------------------------------------------------------------------------------------------
// Scatter
// ---------------------------------------------------------------------------------------------

export type ScatterDatum = Readonly<{ id: string; label: string; x: number; y: number; seriesIndex?: number }>;
export type ScatterGeometry = Readonly<{
  plot: Readonly<{ left: number; right: number; top: number; bottom: number }>;
  xDomain: readonly [number, number]; yDomain: readonly [number, number];
  xTicks: readonly number[]; yTicks: readonly number[];
  points: readonly (ScatterDatum & { px: number; py: number })[];
}>;
/** `yLabels` reserves the left gutter for the formatted y ticks; `insets.left` is then the margin outside them. */
export function resolveScatterGeometry({ points, width, height, insets = chartRecipe.insets.axis, xDomain, yDomain, yLabels }: Readonly<{ points: readonly ScatterDatum[]; width: number; height: number; insets?: ChartInsets; xDomain?: readonly [number, number]; yDomain?: readonly [number, number]; yLabels?: ChartValueLabels | undefined }>): ScatterGeometry {
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const xd = resolveChartDomain(xs, { domain: xDomain, padding: 0.06 }), yd = resolveChartDomain(ys, { domain: yDomain, padding: 0.06 });
  const xTicks = niceTicks(xd[0], xd[1], 4, hasWholeValues(xs)), yTicks = niceTicks(yd[0], yd[1], 4, hasWholeValues(ys));
  const plot = { left: insets.left + (yLabels ? valueAxisGutter(yTicks, yLabels) : 0), right: width - insets.right, top: insets.top, bottom: height - insets.bottom };
  const sx = scaleLinear(xd, [plot.left, plot.right]), sy = scaleLinear(yd, [plot.bottom, plot.top]);
  return { plot, xDomain: xd, yDomain: yd, xTicks, yTicks, points: points.map(p => ({ ...p, px: sx(p.x), py: sy(p.y) })) };
}

// ---------------------------------------------------------------------------------------------
// Focus (scrub / press) and accessibility
// ---------------------------------------------------------------------------------------------

/** Category index whose x is closest to a pointer x, among categories that have any value. */
export function nearestChartIndex(xs: readonly number[], x: number, available?: readonly number[]): number | null {
  const candidates = available ?? xs.map((_, i) => i);
  let best: number | null = null, distance = Infinity;
  for (const index of candidates) {
    const d = Math.abs(xs[index]! - x);
    if (d < distance) { distance = d; best = index; }
  }
  return best;
}
export function nearestScatterPoint(points: readonly Readonly<{ px: number; py: number }>[], x: number, y: number, maxDistance = 32): number | null {
  let best: number | null = null, distance = maxDistance * maxDistance;
  points.forEach((p, i) => { const d = (p.px - x) ** 2 + (p.py - y) ** 2; if (d <= distance) { distance = d; best = i; } });
  return best;
}
/** Adjustable-role step (VoiceOver swipe, arrow keys) over observed indices only. */
export function stepChartIndex(available: readonly number[], current: number | null, direction: 1 | -1): number | null {
  if (!available.length) return null;
  if (current === null) return direction > 0 ? available[0]! : available.at(-1)!;
  const position = available.indexOf(current);
  return available[Math.min(available.length - 1, Math.max(0, (position < 0 ? 0 : position) + direction))]!;
}
export function observedIndices(series: readonly ChartSeries[]): number[] {
  const length = series[0]?.values.length ?? 0;
  return Array.from({ length }, (_, i) => i).filter(i => series.some(item => isChartNumber(item.values[i])));
}
/** Index of the highest and lowest observation of one series (stock-chart high/low markers). */
export function seriesExtremes(values: readonly ChartValue[]): Readonly<{ max: number; min: number }> | null {
  let max = -1, min = -1;
  values.forEach((value, i) => {
    if (!isChartNumber(value)) return;
    if (max < 0 || value > values[max]!) max = i;
    if (min < 0 || value < values[min]!) min = i;
  });
  return max < 0 ? null : { max, min };
}

/**
 * Text alternative for an image-like chart: every category's values in order, product-formatted.
 * Products pass localized `format`; HJM never formats numbers into a language itself.
 */
export function describeChart(categories: readonly string[], series: readonly ChartSeries[], format: (value: number) => string, missing: string): string {
  return series.map(item => `${item.label}: ${categories.map((category, i) => { const v = item.values[i]; return `${category} ${isChartNumber(v) ? format(v) : missing}`; }).join(", ")}`).join(". ");
}

export const chartBehavior = {
  controlled: ["focusIndex"],
  inputs: ["categories", "series", "kind", "orientation", "layout", "domain", "invert", "curve"],
  events: ["onFocusChange"],
  configuration: { curve: ["linear", "monotone", "step"], orientation: ["vertical", "horizontal"], layout: ["grouped", "stacked"] },
  defaults: { curve: "linear", orientation: "vertical", layout: "grouped" },
  stateAxes: { value: ["focused", "scrubbing"], content: ["idle", "empty"] },
  web: { roles: ["img", "slider"], keyboard: ["ArrowLeft", "ArrowRight", "Home", "End"], focus: "native" },
  native: { roles: ["adjustable", "image"], states: [], actions: ["increment", "decrement"] },
  scenarios: [
    "missing-values-split-the-line-instead-of-drawing-zero",
    "bars-and-stacks-always-include-a-zero-baseline",
    "inverted-scale-puts-the-best-rank-on-top",
    "scrubbing-reports-the-focused-index-and-releasing-restores-the-latest",
    "the-focused-point-is-reachable-without-a-drag-via-adjustable-or-arrow-keys",
    "series-colors-come-from-the-product-or-the-dataviz-palette-never-status-colors",
    "brand-tone-paints-a-single-series-in-the-brand-ink-and-leaves-several-on-the-palette",
    "every-chart-exposes-a-product-formatted-text-alternative",
    "radar-axes-share-one-domain",
    "pie-slices-ignore-negative-and-missing-values",
  ],
} as const satisfies BehaviorContract;

/** Excluding a slice changes the denominator; selecting one only emphasizes it (Lucian 097). */
export function resolvePieVisibility(data: readonly Readonly<{ id: string; value: number | null }>[], excludedIds: readonly string[] = []) {
  const ids = new Set(data.map(datum => datum.id)), excluded = new Set(excludedIds);
  if (ids.size !== data.length || data.some(datum => !datum.id.trim())) throw new TypeError("Pie data requires distinct nonempty ids");
  if (excluded.size !== excludedIds.length || excludedIds.some(id => !ids.has(id))) throw new TypeError("Excluded pie ids must be distinct known ids");
  // Keep the existing geometry contract: negative/nonfinite/missing values never enter a share.
  const values = data.map(datum => excluded.has(datum.id) || !isChartNumber(datum.value) || datum.value < 0 ? null : datum.value);
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  if (!Number.isFinite(total)) throw new RangeError("Pie total must be finite");
  return { values, total, includedCount: data.length - excluded.size, observedCount: values.filter(value => value !== null).length };
}
export type PieVisibilitySummary = ReturnType<typeof resolvePieVisibility>;

/** Match both actual polyline vertices before period morphing. Union knots preserve
 * every observation for linear paths; work is bounded by the caller for large data. */
export function prepareChartLineMorph(from: readonly XY[], to: readonly XY[]) {
  if (from.length < 2 || to.length < 2) return null;
  const knots = [...new Set([...from.map((_, i) => i / (from.length - 1)), ...to.map((_, i) => i / (to.length - 1))])].sort((a, b) => a - b);
  const sample = (points: readonly XY[], position: number): XY => {
    const index = position * (points.length - 1), start = Math.floor(index), end = Math.min(points.length - 1, start + 1), t = index - start;
    return { x: points[start]!.x + (points[end]!.x - points[start]!.x) * t, y: points[start]!.y + (points[end]!.y - points[start]!.y) * t };
  };
  const first = knots.map(k => sample(from, k)), last = knots.map(k => sample(to, k));
  return (progress: number): XY[] => {
    const t = Math.max(0, Math.min(1, progress));
    return first.map((point, i) => ({ x: point.x + (last[i]!.x - point.x) * t, y: point.y + (last[i]!.y - point.y) * t }));
  };
}

/**
 * A bar out of focus: its colour at `restOpacity` over the ground, as one opaque colour, so grid lines do not show through
 * it. A product colour that is not `#rrggbb` cannot be mixed here and comes back `null`; draw it at `restOpacity`.
 */
export function resolveChartRestFill(color: string, ground: string): string | null {
  return [color, ground].every(value => /^#[0-9a-f]{6}$/iu.test(value)) ? compositeColor(color, chartRecipe.bar.restOpacity, ground) : null;
}
