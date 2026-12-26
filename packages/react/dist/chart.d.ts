import { type ReactNode } from "react";
import { type ChartSummaryOptions, type ChartLegendLayout, type PieVisibilitySummary, type ChartBarLayout, type ChartCurve, type ChartOrientation, type ChartSeries, type ChartTone, type ScatterDatum } from "@hjmds/design-contracts/components/chart";
import type { HjmCompositionStyleProp } from "./composition-style.js";
type FocusDetail = Readonly<{
    scrubbing: boolean;
}>;
type FocusProps = Readonly<{
    /** Keep the selected-point tooltip visible after release, including tap selection. */
    showFocusLabel?: boolean;
    /** Controlled focused category; `null` shows no focus. */
    focusIndex?: number | null;
    defaultFocusIndex?: number | null;
    onFocusChange?: (index: number | null, detail: FocusDetail) => void;
    /** Keep the scrubbed point after release instead of returning to the default (Native parity, 2026-10-14). */
    holdOnRelease?: boolean;
}>;
type ChartRootProps = Readonly<{
    className?: string;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
}>;
type CartesianCommon = ChartRootProps & Readonly<{
    categories: readonly string[];
    series: readonly ChartSeries[];
    /** Accessible name (Web `aria-label`). Product-localized. */
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    /** Spoken/written for a missing observation in the text alternative. */
    missingLabel: string;
    height?: number;
    /** Width used on the server and before the first ResizeObserver measurement. */
    width?: number;
    domain?: readonly [number, number];
    showAxis?: boolean;
}>;
export type LineChartProps = CartesianCommon & FocusProps & Readonly<{
    /** Fixed selected value, aligned comparison legend and axes; data and wording stay with the product. */
    summary?: ChartSummaryOptions;
    /**
     * Series names and colors above the plot. Defaults to on for two or more series without `summary` (the summary
     * already lists them): a stacked or grouped chart without a legend could not be read (2026-11-06 review).
     */
    showLegend?: boolean;
    curve?: ChartCurve;
    /** dotted: separate vertical drops; bridge: faint edge-to-edge visual guide. Neither creates missing values. */
    missingConnection?: "none" | "dotted" | "bridge";
    /** Gradient area under each line. Defaults to on for a single series. */
    area?: boolean;
    stacked?: boolean;
    /** Smallest value on top (ranks, ERA). */
    invert?: boolean;
    includeZero?: boolean;
    /** Dashed horizontal reference line; `"first"` uses the first observation (previous close). */
    referenceValue?: number | "first";
    /** Labels for the first series' high/low markers, shown while not scrubbing. */
    extremes?: Readonly<{
        high: string;
        low: string;
    }>;
    /** Bubble text above the cursor while scrubbing; defaults to the category. */
    cursorLabel?: (index: number) => string;
    /** Morph actual data changes; reduced motion snaps immediately. */
    animateChanges?: boolean;
    /** Keep the chosen side in series color; mute the other side. */
    scrubEmphasis?: "before" | "after";
    /** Value labels only (rank charts: "#1" at the top). */
    valueAxis?: boolean;
    /** Overrides grid/label ticks. */
    ticks?: readonly number[];
    /** `brand`: a single series without its own `color` is drawn in the brand ink. Default `dataviz` (the palette). */
    tone?: ChartTone;
}>;
export declare function LineChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, width: fallbackWidth, curve, missingConnection, area, stacked, invert, domain, includeZero, referenceValue, extremes, summary, showLegend, showAxis, valueAxis, ticks: tickOverride, cursorLabel, animateChanges, scrubEmphasis, tone, className, layoutStyle, ...focusProps }: LineChartProps): import("react").JSX.Element;
export type BarChartProps = CartesianCommon & FocusProps & Readonly<{
    /** Fixed selected value, aligned comparison legend and axes; data and wording stay with the product. */
    summary?: ChartSummaryOptions;
    /**
     * Series names and colors above the plot. Defaults to on for two or more series without `summary` (the summary
     * already lists them): a stacked or grouped chart without a legend could not be read (2026-11-06 review).
     */
    showLegend?: boolean;
    orientation?: ChartOrientation;
    layout?: ChartBarLayout;
    /**
     * Value label at each bar end (the stack total for stacked bars). Vertical bars side by side draw none when any would
     * lie on another bar or value (`valueLabelsFit`); the bubble, the summary and the description still say them.
     */
    showValues?: boolean;
    /**
     * Bubble text above the pressed vertical bar, as LineChart's `cursorLabel`. Defaults to the category and its values
     * (the slider's value text); a product that needs its own wording (a full date, a unit) gives it here (2026-12-19 Utilverse trend).
     */
    cursorLabel?: (index: number) => string;
    animateChanges?: boolean;
    /** `brand`: a single series without its own `color` is drawn in the brand ink. Default `dataviz` (the palette). */
    tone?: ChartTone;
}>;
export declare function BarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, width: fallbackWidth, orientation, layout, domain, summary, showLegend, showAxis, showValues, cursorLabel, animateChanges, tone, className, layoutStyle, ...focusProps }: BarChartProps): import("react").JSX.Element;
export type ChartLegendItem = Readonly<{
    id: string;
    label: string;
    color: string;
    value?: string;
    /** A 1px edge on the swatch, for a colour that matches the page (a white segment on a white screen). None by default. */
    outlineColor?: string;
}>;
export type ChartLegendProps = ChartRootProps & Readonly<{
    items: readonly ChartLegendItem[];
    exclusion?: Readonly<{
        excludedIds: readonly string[];
        onToggle: (id: string) => void;
        label: (item: ChartLegendItem, included: boolean) => string;
    }>;
    selectedId?: string | null;
    /** When given, rows are toggle buttons; pressing the selected row clears the selection. */
    onSelect?: (id: string | null) => void;
    /**
     * `stack`: one row per series. `inline`: entries flow on a line and wrap (chartRecipe.legend.layouts). Web default:
     * `inline` without `onSelect`, `stack` once rows are selection buttons — the 1.41 behavior.
     */
    layout?: ChartLegendLayout;
}>;
/** Swatch + label (+ value). Color is never the only encoding: every row carries its label. */
export declare function ChartLegend({ items, selectedId, onSelect, exclusion, layout: layoutProp, className, layoutStyle }: ChartLegendProps): import("react").JSX.Element;
export type PieDatum = Readonly<{
    id: string;
    label: string;
    value: number | null;
    color?: string;
}>;
export type PieChartProps = ChartRootProps & Readonly<{
    data: readonly PieDatum[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    donut?: boolean;
    size?: number;
    /** Rendered in the donut hole (ignored for a full pie). */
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
export declare function PieChart({ data, accessibilityLabel, formatValue, donut, size, centerContent, selectedId, defaultSelectedId, onSelect, showLegend, exclusion, className, layoutStyle, }: PieChartProps): import("react").JSX.Element;
export type RadarChartProps = ChartRootProps & Readonly<{
    /** At least three axes. */
    categories: readonly string[];
    series: readonly ChartSeries[];
    accessibilityLabel: string;
    formatValue: (value: number) => string;
    missingLabel: string;
    /** One shared domain for every axis; defaults to 0..max. */
    domain?: readonly [number, number];
    levels?: number;
    size?: number;
    /** Defaults to on for more than one series. */
    showLegend?: boolean;
}>;
export declare function RadarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, domain, levels, size, showLegend, className, layoutStyle, }: RadarChartProps): import("react").JSX.Element;
export type ScatterChartProps = ChartRootProps & Readonly<{
    points: readonly ScatterDatum[];
    accessibilityLabel: string;
    xLabel: string;
    yLabel: string;
    formatX: (value: number) => string;
    formatY: (value: number) => string;
    height?: number;
    /** Width used on the server and before the first ResizeObserver measurement. */
    width?: number;
    /** Legend labels by `seriesIndex`; the legend shows for two or more. */
    seriesLabels?: readonly string[];
    focusId?: string | null;
    onFocusChange?: (id: string | null) => void;
}>;
export declare function ScatterChart({ points, accessibilityLabel, xLabel, yLabel, formatX, formatY, height, width: fallbackWidth, seriesLabels, focusId, onFocusChange, className, layoutStyle, }: ScatterChartProps): import("react").JSX.Element;
export type SparklineProps = ChartRootProps & Readonly<{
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
export declare function Sparkline({ values, color, invert, domain, width, height, accessibilityLabel, missingConnection, tone, className, layoutStyle, }: SparklineProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=chart.d.ts.map