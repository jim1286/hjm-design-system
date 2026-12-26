import { type ReactNode } from "react";
import { type ChartSummaryOptions, type PieVisibilitySummary, type ChartLegendLayout, type ChartBarLayout, type ChartCurve, type ChartOrientation, type ChartSeries, type ScatterDatum, type ChartTone } from "@hjmds/design-contracts/components/chart";
type FocusProps = Readonly<{
    /** Keep the selected-point tooltip visible after release, including tap selection. */
    showFocusLabel?: boolean;
    focusIndex?: number | null;
    defaultFocusIndex?: number | null;
    onFocusChange?: (index: number | null, detail: Readonly<{
        scrubbing: boolean;
    }>) => void;
    /**
     * Keep the scrubbed point selected after the finger lifts (2026-10-14, Yajalal QA: snapping back to
     * the latest point on release read as the chart "moving by itself"). Default false = wagmi-style reset.
     */
    holdOnRelease?: boolean;
}>;
export type LineChartProps = Readonly<{
    /** Fixed selected value, aligned comparison legend and axes; data and wording stay with the product. */
    summary?: ChartSummaryOptions;
    /**
     * Series names and colors above the plot. Defaults to on for two or more series without `summary` (the summary
     * already lists them): a stacked or grouped chart without a legend could not be read (2026-11-06 review).
     */
    showLegend?: boolean;
    categories: readonly string[];
    series: readonly ChartSeries[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    missingLabel: string;
    height?: number;
    curve?: ChartCurve;
    /** Dotted drops mark observed edges beside leading, interior or trailing gaps; bridge only joins interior edges. */
    missingConnection?: "none" | "dotted" | "bridge";
    area?: boolean;
    stacked?: boolean;
    invert?: boolean;
    domain?: readonly [number, number];
    includeZero?: boolean;
    referenceValue?: number | "first";
    extremes?: Readonly<{
        high: string;
        low: string;
    }>;
    showAxis?: boolean;
    /** Value labels only (no category labels), e.g. rank charts that must show "#1" at the top. */
    valueAxis?: boolean;
    /** Overrides grid/label ticks (rank charts: [1, 5, 10]). */
    ticks?: readonly number[];
    cursorLabel?: (index: number) => string;
    /** Morph actual data changes; reduced motion snaps immediately. */
    animateChanges?: boolean;
    /** Keep the chosen side in series color; mute the other side. */
    scrubEmphasis?: "before" | "after";
    /** `brand`: a single series without its own `color` is drawn in the brand ink. Default `dataviz` (the palette). */
    tone?: ChartTone;
} & FocusProps>;
export declare function LineChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, curve, missingConnection, area, stacked, invert, domain, includeZero, referenceValue, extremes, summary, showLegend, showAxis, valueAxis, ticks: tickOverride, cursorLabel, animateChanges, scrubEmphasis, tone, ...focusProps }: LineChartProps): import("react").JSX.Element;
export type BarChartProps = Readonly<{
    /** Fixed selected value, aligned comparison legend and axes; data and wording stay with the product. */
    summary?: ChartSummaryOptions;
    /**
     * Series names and colors above the plot. Defaults to on for two or more series without `summary` (the summary
     * already lists them): a stacked or grouped chart without a legend could not be read (2026-11-06 review).
     */
    showLegend?: boolean;
    categories: readonly string[];
    series: readonly ChartSeries[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    missingLabel: string;
    height?: number;
    orientation?: ChartOrientation;
    layout?: ChartBarLayout;
    domain?: readonly [number, number];
    showAxis?: boolean;
    /**
     * Value label at each bar end (the stack total for stacked bars). Vertical bars side by side draw none when any would
     * lie on another bar or value (`valueLabelsFit`); the bubble, the summary and the description still say them.
     */
    showValues?: boolean;
    /**
     * Bubble text above the pressed vertical bar, as LineChart's `cursorLabel`. Defaults to the category and its values
     * joined by " · "; a product that needs its own wording (a full date, a unit) gives it here (2026-12-19 Utilverse trend).
     */
    cursorLabel?: (index: number) => string;
    animateChanges?: boolean;
    /** `brand`: a single series without its own `color` is drawn in the brand ink. Default `dataviz` (the palette). */
    tone?: ChartTone;
} & FocusProps>;
export declare function BarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, orientation, layout, domain, summary, showLegend, showAxis, showValues, cursorLabel, animateChanges, tone, ...focusProps }: BarChartProps): import("react").JSX.Element;
export type ChartLegendItem = Readonly<{
    id: string;
    label: string;
    color: string;
    value?: string;
    /** Hairline inside the swatch, for a colour that can match the ground (a white team colour). None by default. */
    outlineColor?: string;
}>;
export type ChartLegendProps = Readonly<{
    items: readonly ChartLegendItem[];
    exclusion?: Readonly<{
        excludedIds: readonly string[];
        onToggle: (id: string) => void;
        label: (item: ChartLegendItem, included: boolean) => string;
    }>;
    selectedId?: string | null;
    onSelect?: (id: string | null) => void;
    /** `stack` (default): one row per series. `inline`: entries flow on a line and wrap (chartRecipe.legend.layouts). */
    layout?: ChartLegendLayout;
}>;
export declare function ChartLegend({ items, selectedId, onSelect, exclusion, layout }: ChartLegendProps): import("react").JSX.Element;
export type PieDatum = Readonly<{
    id: string;
    label: string;
    value: number | null;
    color?: string;
}>;
export type PieChartProps = Readonly<{
    data: readonly PieDatum[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    donut?: boolean;
    size?: number;
    centerContent?: ReactNode | ((summary: PieVisibilitySummary) => ReactNode);
    /** Controlled denominator filtering, independent of selectedId emphasis. */
    exclusion?: Readonly<{
        excludedIds: readonly string[];
        onExcludedIdsChange: (ids: readonly string[]) => void;
        label: (datum: PieDatum, included: boolean) => string;
    }>;
    selectedId?: string | null;
    defaultSelectedId?: string | null;
    onSelect?: (id: string | null) => void;
    showLegend?: boolean;
}>;
export declare function PieChart({ data, accessibilityLabel, formatValue, donut, size, centerContent, selectedId, defaultSelectedId, onSelect, showLegend, exclusion }: PieChartProps): import("react").JSX.Element;
export type RadarChartProps = Readonly<{
    categories: readonly string[];
    series: readonly ChartSeries[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    missingLabel: string;
    domain?: readonly [number, number];
    levels?: number;
    size?: number;
    showLegend?: boolean;
}>;
export declare function RadarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, domain, levels, size, showLegend }: RadarChartProps): import("react").JSX.Element;
export type ScatterChartProps = Readonly<{
    points: readonly ScatterDatum[];
    accessibilityLabel: string;
    xLabel: string;
    yLabel: string;
    formatX: (value: number) => string;
    formatY: (value: number) => string;
    height?: number;
    seriesLabels?: readonly string[];
    focusId?: string | null;
    onFocusChange?: (id: string | null) => void;
}>;
export declare function ScatterChart({ points, accessibilityLabel, xLabel, yLabel, formatX, formatY, height, seriesLabels, focusId, onFocusChange }: ScatterChartProps): import("react").JSX.Element;
export type SparklineProps = Readonly<{
    values: readonly (number | null)[];
    color?: string;
    invert?: boolean;
    domain?: readonly [number, number];
    width?: number;
    height?: number;
    /** `bridge` (default) joins interior gaps with a faint dashed guide; `none` leaves them broken. */
    missingConnection?: "none" | "bridge";
    /** Omit when the adjacent text already states the value; the sparkline is then decorative. */
    accessibilityLabel?: string;
    /** `brand`: the line in the brand ink when no `color` is given. Default `dataviz` (the palette's first colour). */
    tone?: ChartTone;
}>;
export declare function Sparkline({ values, color, invert, domain, width, height, accessibilityLabel, missingConnection, tone }: SparklineProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=chart.d.ts.map