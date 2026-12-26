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
export type ChartInsets = Readonly<{
    top: number;
    right: number;
    bottom: number;
    left: number;
}>;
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
export declare function usesChartBrandSeries(tone: ChartTone, seriesCount: number): boolean;
export type ChartOrientation = "vertical" | "horizontal";
export type ChartBarLayout = "grouped" | "stacked";
/**
 * ChartLegend arrangement (2026-10-23). `stack`: one row per series (32 minimum row, values aligned at the end).
 * `inline`: entries flow on one line and wrap — a compact key under a map or chart. Choose-window's map legend could
 * not adopt ChartLegend because Native only stacked rows.
 */
export type ChartLegendLayout = "stack" | "inline";
/** Fixed selected-value summary shared by Cartesian charts. Text and the primary series are product inputs. */
export type ChartSummaryOptions = Readonly<{
    label?: string;
    seriesId?: string;
    compact?: boolean;
}>;
/** Preserve missing values and numeric extrema; paint order must not choose the product's primary series. */
export declare function resolveChartSummary(categories: readonly string[], series: readonly ChartSeries[], focus: number | null, options: ChartSummaryOptions): {
    primary: Readonly<{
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
    label: string;
    category: string | null;
    value: number | null;
    items: {
        series: Readonly<{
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
        index: number;
        value: number | null;
    }[];
    high: {
        category: string;
        value: number;
    } | null;
    low: {
        category: string;
        value: number;
    } | null;
};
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
export declare function resolveChartCategoryTicks(categories: readonly string[], width: number, fontSize?: number): readonly number[];
/** A category label to draw: its category index and the x of its centre (draw it with a middle anchor). */
export type ChartCategoryLabel = Readonly<{
    index: number;
    x: number;
}>;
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
export declare function resolveChartCategoryLabels(categories: readonly string[], positions: readonly number[], bounds: readonly [number, number], fontSize?: number): readonly ChartCategoryLabel[];
/**
 * Width an SVG chart label will take, from its characters and the label font size actually drawn. SVG text cannot be
 * measured before layout on Native, so both renderers reserve room from this one estimate. It is an upper bound: too
 * narrow cuts a label or lets two touch, too wide only leaves a few pixels. A profile may set the UI font to a
 * monospace face (`terminal`), whose space and full stop are as wide as its letters, so the wider of the two totals counts.
 */
export declare function estimateChartLabelWidth(label: string, fontSize: number): number;
/** Formatted value-axis labels a Cartesian geometry reserves its left gutter for. */
export type ChartValueLabels = Readonly<{
    format: (value: number) => string;
    /** The label font size the renderer draws, text scale included. */
    fontSize: number;
    /** Ticks the renderer labels instead of the geometry's own (LineChart `ticks`). */
    ticks?: readonly number[] | undefined;
}>;
/**
 * `label` as drawn in `maxWidth`: whole when the estimate fits, otherwise cut at a character and ended with an ellipsis.
 * SVG text has no line clamp on Native, so a too-long category label would run under the plot. The full label stays in
 * the chart's accessible description.
 */
export declare function fitChartLabel(label: string, fontSize: number, maxWidth: number): string;
export type ChartPlot = Readonly<{
    index: number;
    seriesIndex: number;
    x: number;
    y: number;
    value: number;
}>;
export declare const chartRecipe: {
    readonly summary: {
        readonly gap: 12;
        readonly labelVariant: "caption";
        readonly valueVariant: "title";
        readonly compactValueVariant: "bodyLarge";
    };
    readonly heights: {
        readonly sparkline: 28;
        readonly compact: 128;
        readonly regular: 180;
        readonly tall: 240;
    };
    readonly insets: {
        readonly plot: {
            readonly top: 20;
            readonly right: 9;
            readonly bottom: 9;
            readonly left: 9;
        };
        readonly axis: {
            readonly top: 16;
            readonly right: 9;
            readonly bottom: 20;
            readonly left: 8;
        };
    };
    /**
     * Value-axis labels end `labelGap` before the plot edge. `labelAdvance` is the em width per character class used to
     * size label room, in em so profile typography and text scale carry into the estimate. Each value is the widest glyph
     * of its class, rounded up, in the regular and medium weights of Pretendard and the fonts drawn without it: SF at 11pt,
     * Apple SD Gothic Neo, Noto Sans CJK KR, Helvetica and Arial (font files read 2026-12-24). One 7/11 for Latin and one
     * 12/11 for the rest counted a space and a Hangul syllable a quarter to twice too wide, which pushed an uncut
     * "2021년 정규시즌 전체" 14px off its point, yet counted W, m and % too narrow. `other` keeps the 12/11 for scripts not
     * listed; `monospace` covers Menlo and SF Mono.
     */
    readonly axis: {
        readonly labelGap: 6;
        readonly labelAdvance: {
            readonly slim: 0.41;
            readonly regular: 0.67;
            readonly capital: 0.83;
            readonly full: 1.03;
            readonly hangul: 0.92;
            readonly emoji: 1.37;
            readonly other: number;
            readonly monospace: 0.62;
        };
    };
    readonly line: {
        readonly strokeWidth: 2.4;
        readonly contextStrokeWidth: 1.5;
        readonly contextPointRadius: 3.5;
        readonly dash: readonly [5, 4];
        readonly lowSampleRadius: 3.5;
        readonly lowSampleStrokeWidth: 1.5;
        readonly pointRadius: 4.5;
        readonly focusHaloRadius: 9;
        readonly focusHaloOpacity: 0.25;
        readonly missingDash: readonly [1, 5];
        readonly missingOpacity: 0.55;
    };
    readonly area: {
        readonly topOpacity: 0.32;
        readonly bottomOpacity: 0;
    };
    /**
     * `valueGap`: from a horizontal bar's end to its `showValues` label (the 4px both renderers drew). `categoryGap`: from
     * a horizontal bar's category label to the plot (the 8px both renderers drew). `categoryMaxRatio`: the most of the
     * chart width the category label gutter may take, so a long name is shortened instead of squeezing the bars.
     */
    readonly bar: {
        readonly stackGap: 1;
        readonly radius: number;
        readonly maxWidth: 28;
        readonly bandPadding: 0.36;
        readonly groupGap: 2;
        readonly restOpacity: 0.4;
        readonly valueGap: 4;
        readonly categoryGap: 12;
        readonly categoryMaxRatio: number;
    };
    readonly pie: {
        readonly donutRatio: 0.62;
        readonly padAngle: 0.012;
        readonly minLabelPercent: 4;
    };
    readonly radar: {
        readonly levels: 4;
        readonly strokeWidth: 2;
        readonly fillOpacity: 0.22;
        readonly labelOffset: 12;
        readonly minRadiusRatio: 0.6;
        readonly valueLine: 14;
    };
    readonly scatter: {
        readonly radius: 5;
        readonly focusRadius: 8;
    };
    readonly sparkline: {
        readonly width: 72;
        readonly height: 28;
        readonly strokeWidth: 1.8;
        readonly padding: 2;
    };
    readonly cursor: {
        readonly strokeWidth: 1;
        readonly dash: readonly [2, 3];
    };
    readonly reference: {
        readonly dash: readonly [2, 4];
    };
    /**
     * ChartLegend geometry shared by both renderers. `itemGap` separates swatch, label and value inside one entry;
     * `inline` puts `columnGap` between entries and `rowGap` between wrapped lines. The values are the ones Web already
     * drew for its passive legend, now also used by Native.
     */
    readonly legend: {
        readonly swatch: {
            readonly size: 10;
            readonly radius: 3;
        };
        readonly itemGap: 8;
        readonly dimmedOpacity: 0.5;
        readonly layouts: {
            readonly stack: {
                readonly rowGap: 4;
                readonly rowMinHeight: 32;
            };
            readonly inline: {
                readonly rowGap: 4;
                readonly columnGap: 16;
            };
        };
    };
    readonly chrome: {
        readonly axisLine: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly axisLabel: Readonly<{
            source: "theme";
            key: "textMuted";
            alpha?: number;
        }>;
        readonly gridLine: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly legendLabel: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly tooltipSurface: Readonly<{
            source: "theme";
            key: "surface";
            alpha?: number;
        }>;
        readonly tooltipBorder: Readonly<{
            source: "theme";
            key: "border";
            alpha?: number;
        }>;
        readonly tooltipContent: Readonly<{
            source: "theme";
            key: "textBody";
            alpha?: number;
        }>;
        readonly labelSurface: Readonly<{
            source: "theme";
            key: "bg";
            alpha?: number;
        }>;
        readonly labelContent: Readonly<{
            source: "theme";
            key: "text";
            alpha?: number;
        }>;
        readonly lineWidth: 1;
        readonly gridWidth: 1;
        readonly labelVariant: "caption";
        readonly legendVariant: "label";
    };
    readonly defaults: {
        readonly tone: "dataviz";
    };
    /** `tone="brand"`: the brand content ink, the colour HJM already uses for brand marks on the canvas (Rating stars). */
    readonly brandSeries: Readonly<{
        source: "theme";
        key: "contentBrand";
        alpha?: number;
    }>;
};
export declare function validateChartLegendLayout(value: unknown): asserts value is ChartLegendLayout;
export declare function validateChartSeries(categories: readonly string[], series: readonly ChartSeries[]): void;
export declare const isChartNumber: (value: ChartValue | undefined) => value is number;
/**
 * "Nice" step (1, 2, 2.5, 5 × 10^n) so axis labels read like 0/25/50 rather than 0/23.7/47.4. With `whole`, only
 * whole-number steps qualify: counts and won amounts cannot sit on 0.5 or 2.5 (2026-12-08, an all-zero spend chart
 * labelled 0.5원 steps).
 */
export declare function niceStep(span: number, count: number, whole?: boolean): number;
/** Ticks on nice steps inside [min, max]; `whole` keeps them on whole numbers for whole-number data. */
export declare function niceTicks(min: number, max: number, count?: number, whole?: boolean): number[];
export type ChartDomainOptions = Readonly<{
    domain?: readonly [number, number] | undefined;
    includeZero?: boolean | undefined;
    nice?: boolean | undefined;
    padding?: number | undefined;
}>;
/**
 * Value domain. Lines zoom to the observed range (stock charts) unless `includeZero`; bars always
 * include zero so heights compare honestly. `padding` widens a flat series so it is not drawn on an edge.
 * `nice` rounds the ends out to the ticks; vertical bars and stacked areas do so by default.
 */
export declare function resolveChartDomain(values: readonly ChartValue[], { domain, includeZero, nice, padding }?: ChartDomainOptions): readonly [number, number];
/** Linear scale from value domain to pixel range; `invert` puts the minimum at the top (ranks, ERA). */
export declare function scaleLinear(domain: readonly [number, number], range: readonly [number, number], invert?: boolean): (value: number) => number;
export type ChartBand = Readonly<{
    step: number;
    bandwidth: number;
    start(index: number): number;
    center(index: number): number;
}>;
export declare function scaleBand(count: number, range: readonly [number, number], padding?: number): ChartBand;
/** Evenly spaced x positions for line/area categories (first and last on the plot edges). */
export declare function pointPositions(count: number, range: readonly [number, number]): number[];
type XY = Readonly<{
    x: number;
    y: number;
}>;
export declare function linePath(points: readonly XY[], curve?: ChartCurve): string;
/** Closed area under a line down to `floor` (or between two edges for stacked areas via `lower`). */
export declare function areaPath(points: readonly XY[], floor: number, curve?: ChartCurve, lower?: readonly XY[]): string;
/** Splits a series at missing values: a skipped month is a gap, never an interpolated trend. */
export declare function splitSegments<T extends {
    value: number;
} | null>(plots: readonly T[]): Exclude<T, null>[][];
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
    plot: Readonly<{
        left: number;
        right: number;
        top: number;
        bottom: number;
    }>;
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
export declare function resolveLineGeometry({ categories, series, width, height, insets, invert, stacked, valueLabels, ...domainOptions }: LineGeometryInput): LineGeometry;
/** Cumulative [lower, upper] per series per category; missing values do not add to the stack. */
export declare function stackValues(series: readonly ChartSeries[]): (readonly [number, number] | null)[][];
export type ChartBar = Readonly<{
    index: number;
    seriesIndex: number;
    value: number;
    x: number;
    y: number;
    width: number;
    height: number;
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
    plot: Readonly<{
        left: number;
        right: number;
        top: number;
        bottom: number;
    }>;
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
export declare function resolveBarGeometry({ categories, series, width, height, insets, orientation, layout, valueLabels, barValueLabels, categoryLabels, ...domainOptions }: BarGeometryInput): BarGeometry;
/**
 * SVG path of one bar. A grouped bar rounds all four corners; a stack is one bar, so only the piece at its outer end is
 * rounded, on the two corners away from zero. The radius never passes half of either side.
 */
export declare function chartBarPath({ x, y, width, height }: Readonly<{
    x: number;
    y: number;
    width: number;
    height: number;
}>, { radius: requested, vertical, layout, outerEnd, negative }: Readonly<{
    radius: number;
    vertical: boolean;
    layout: ChartBarLayout;
    outerEnd: boolean;
    negative: boolean;
}>): string;
export type PieSlice = Readonly<{
    index: number;
    value: number;
    percent: number;
    startAngle: number;
    endAngle: number;
    path: string;
    centroid: XY;
}>;
/** Annular sector from 12 o'clock clockwise. `innerRadius` 0 draws a pie wedge. */
export declare function arcPath(cx: number, cy: number, outerRadius: number, innerRadius: number, startAngle: number, endAngle: number): string;
/** Negative and missing values are excluded: a share of a whole cannot be negative. */
export declare function resolvePieGeometry(values: readonly ChartValue[], { cx, cy, radius: outer, innerRadius, padAngle }: Readonly<{
    cx: number;
    cy: number;
    radius: number;
    innerRadius?: number;
    padAngle?: number;
}>): PieSlice[];
/** `drawnLabel` is `label`, shortened when `axisLabels` leaves it no room. */
export type RadarAxis = Readonly<{
    index: number;
    label: string;
    drawnLabel: string;
    angle: number;
    end: XY;
    labelAt: XY;
    anchor: "start" | "middle" | "end";
}>;
export type RadarGeometry = Readonly<{
    axes: readonly RadarAxis[];
    rings: readonly string[];
    polygons: readonly Readonly<{
        seriesIndex: number;
        path: string;
        points: readonly (XY & {
            index: number;
            value: number | null;
        })[];
    }>[];
}>;
/**
 * Radar (spider) chart. All axes share one domain (0..max by default) because the products'
 * ratings are on one 0–100 scale; per-axis scales would make the polygon area meaningless.
 *
 * `axisLabels` keeps the labels inside a drawing `width` wide (the width the chart is given, not the polygon's square): `radius` shrinks until each axis name (and its line in
 * `values`) fits beside the polygon, down to `chartRecipe.radar.minRadiusRatio` of it, and a name still too long is cut.
 * `values` are drawn `chartRecipe.radar.valueLine` under the name; the name over the top axis moves up by that much, or its
 * value would lie on the polygon.
 */
export declare function resolveRadarGeometry({ categories, series, cx, cy, radius, domain, levels, labelOffset, axisLabels }: Readonly<{
    categories: readonly string[];
    series: readonly ChartSeries[];
    cx: number;
    cy: number;
    radius: number;
    domain?: readonly [number, number];
    levels?: number;
    labelOffset?: number;
    axisLabels?: Readonly<{
        width: number;
        fontSize: number;
        values?: readonly string[];
    }> | undefined;
}>): RadarGeometry;
export type ScatterDatum = Readonly<{
    id: string;
    label: string;
    x: number;
    y: number;
    seriesIndex?: number;
}>;
export type ScatterGeometry = Readonly<{
    plot: Readonly<{
        left: number;
        right: number;
        top: number;
        bottom: number;
    }>;
    xDomain: readonly [number, number];
    yDomain: readonly [number, number];
    xTicks: readonly number[];
    yTicks: readonly number[];
    points: readonly (ScatterDatum & {
        px: number;
        py: number;
    })[];
}>;
/** `yLabels` reserves the left gutter for the formatted y ticks; `insets.left` is then the margin outside them. */
export declare function resolveScatterGeometry({ points, width, height, insets, xDomain, yDomain, yLabels }: Readonly<{
    points: readonly ScatterDatum[];
    width: number;
    height: number;
    insets?: ChartInsets;
    xDomain?: readonly [number, number];
    yDomain?: readonly [number, number];
    yLabels?: ChartValueLabels | undefined;
}>): ScatterGeometry;
/** Category index whose x is closest to a pointer x, among categories that have any value. */
export declare function nearestChartIndex(xs: readonly number[], x: number, available?: readonly number[]): number | null;
export declare function nearestScatterPoint(points: readonly Readonly<{
    px: number;
    py: number;
}>[], x: number, y: number, maxDistance?: number): number | null;
/** Adjustable-role step (VoiceOver swipe, arrow keys) over observed indices only. */
export declare function stepChartIndex(available: readonly number[], current: number | null, direction: 1 | -1): number | null;
export declare function observedIndices(series: readonly ChartSeries[]): number[];
/** Index of the highest and lowest observation of one series (stock-chart high/low markers). */
export declare function seriesExtremes(values: readonly ChartValue[]): Readonly<{
    max: number;
    min: number;
}> | null;
/**
 * Text alternative for an image-like chart: every category's values in order, product-formatted.
 * Products pass localized `format`; HJM never formats numbers into a language itself.
 */
export declare function describeChart(categories: readonly string[], series: readonly ChartSeries[], format: (value: number) => string, missing: string): string;
export declare const chartBehavior: {
    readonly controlled: readonly ["focusIndex"];
    readonly inputs: readonly ["categories", "series", "kind", "orientation", "layout", "domain", "invert", "curve"];
    readonly events: readonly ["onFocusChange"];
    readonly configuration: {
        readonly curve: readonly ["linear", "monotone", "step"];
        readonly orientation: readonly ["vertical", "horizontal"];
        readonly layout: readonly ["grouped", "stacked"];
    };
    readonly defaults: {
        readonly curve: "linear";
        readonly orientation: "vertical";
        readonly layout: "grouped";
    };
    readonly stateAxes: {
        readonly value: readonly ["focused", "scrubbing"];
        readonly content: readonly ["idle", "empty"];
    };
    readonly web: {
        readonly roles: readonly ["img", "slider"];
        readonly keyboard: readonly ["ArrowLeft", "ArrowRight", "Home", "End"];
        readonly focus: "native";
    };
    readonly native: {
        readonly roles: readonly ["adjustable", "image"];
        readonly states: readonly [];
        readonly actions: readonly ["increment", "decrement"];
    };
    readonly scenarios: readonly ["missing-values-split-the-line-instead-of-drawing-zero", "bars-and-stacks-always-include-a-zero-baseline", "inverted-scale-puts-the-best-rank-on-top", "scrubbing-reports-the-focused-index-and-releasing-restores-the-latest", "the-focused-point-is-reachable-without-a-drag-via-adjustable-or-arrow-keys", "series-colors-come-from-the-product-or-the-dataviz-palette-never-status-colors", "brand-tone-paints-a-single-series-in-the-brand-ink-and-leaves-several-on-the-palette", "every-chart-exposes-a-product-formatted-text-alternative", "radar-axes-share-one-domain", "pie-slices-ignore-negative-and-missing-values"];
};
/** Excluding a slice changes the denominator; selecting one only emphasizes it (Lucian 097). */
export declare function resolvePieVisibility(data: readonly Readonly<{
    id: string;
    value: number | null;
}>[], excludedIds?: readonly string[]): {
    values: (number | null)[];
    total: number;
    includedCount: number;
    observedCount: number;
};
export type PieVisibilitySummary = ReturnType<typeof resolvePieVisibility>;
/** Match both actual polyline vertices before period morphing. Union knots preserve
 * every observation for linear paths; work is bounded by the caller for large data. */
export declare function prepareChartLineMorph(from: readonly XY[], to: readonly XY[]): ((progress: number) => XY[]) | null;
/**
 * A bar out of focus: its colour at `restOpacity` over the ground, as one opaque colour, so grid lines do not show through
 * it. A product colour that is not `#rrggbb` cannot be mixed here and comes back `null`; draw it at `restOpacity`.
 */
export declare function resolveChartRestFill(color: string, ground: string): string | null;
export {};
//# sourceMappingURL=chart.d.ts.map