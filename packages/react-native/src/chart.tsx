import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AppState, Platform, PanResponder, Pressable, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { resolveDatavizSeriesColor } from "@hjmds/design-contracts/dataviz";
import {
  resolveChartSummary, resolveChartRestFill, resolveChartCategoryLabels, type ChartSummaryOptions,
  prepareChartLineMorph,
  areaPath, chartBarPath, chartRecipe, describeChart, fitChartLabel, isChartNumber, linePath, nearestChartIndex, nearestScatterPoint, observedIndices,
  resolveBarGeometry, resolveLineGeometry, resolvePieGeometry, resolvePieVisibility, type PieVisibilitySummary, resolveRadarGeometry, resolveScatterGeometry, seriesExtremes,
  splitSegments, stackValues, stepChartIndex, validateChartLegendLayout, validateChartSeries,
  type ChartBar, type ChartLegendLayout, type ChartBarLayout, type ChartCurve, type ChartOrientation, type ChartSeries, type ScatterDatum,
  type ChartTone, usesChartBrandSeries,
} from "@hjmds/design-contracts/components/chart";
import { control, spacing, glyph, stroke } from "@hjmds/design-contracts/foundations";
import { RaisedSurfaceContext } from "./internal/raised-surface.js";
import { PhysicalLayer } from "./internal/physical-layer.js";
import { SurfaceFrameContext } from "./internal/surface-frame.js";
// Chart labels and values use the text emphasis scale, the same weight the Web `.hjm-chart__*` rules read.
import { selectionControlRecipe, textRecipe } from "@hjmds/design-contracts/recipes";
import { Text, useHjmTextFace } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { useContainerWidth, useMeasureBeforePaint } from "./internal/use-measure-before-paint.js";
import ArrowUp from "lucide-react-native/icons/arrow-up";
import ArrowRight from "lucide-react-native/icons/arrow-right";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { SelectionMark } from "./internal/selection-mark.js";

// react-native-svg forwards native-only props to SVG DOM on Expo Web. Keep the
// decorative drawing hidden with the host platform's accessibility property.
const decorativeSvgAccessibility = Platform.OS === "web" ? { "aria-hidden": true as const } : { accessible: false };

/*
 * Native chart renderers (2026-10-14). Geometry, domains, stacking, gaps and accessibility text come
 * from `@hjmds/design-contracts/components/chart`; this file only paints with react-native-svg and
 * translates touch into the contract's focus index. The interaction model follows
 * react-native-wagmi-charts (press-and-drag cursor, release returns to the latest value) and
 * victory-native's chart press state, implemented with PanResponder so no gesture-handler root is needed.
 */

type FocusProps = Readonly<{
  /** Keep the selected-point tooltip visible after release, including tap selection. */
  showFocusLabel?: boolean;
  focusIndex?: number | null;
  defaultFocusIndex?: number | null;
  onFocusChange?: (index: number | null, detail: Readonly<{ scrubbing: boolean }>) => void;
  /**
   * Keep the scrubbed point selected after the finger lifts (2026-10-14, Yajalal QA: snapping back to
   * the latest point on release read as the chart "moving by itself"). Default false = wagmi-style reset.
   */
  holdOnRelease?: boolean;
}>;

/** `tone` and the series count decide whether the one series takes the brand ink (`usesChartBrandSeries`). */
function useChartPalette(tone: ChartTone = chartRecipe.defaults.tone, seriesCount = 0) {
  const theme = useHjmNativeTheme();
  const resolved = theme.environment.theme;
  const brand = usesChartBrandSeries(tone, seriesCount) ? resolveColorReference(chartRecipe.brandSeries, theme.palette) : null;
  return {
    theme,
    seriesColor: (series: Readonly<{ color?: string | undefined }>, index: number) => series.color ?? brand ?? resolveDatavizSeriesColor(resolved, index),
    grid: resolveColorReference(chartRecipe.chrome.gridLine, theme.palette),
    axis: resolveColorReference(chartRecipe.chrome.axisLine, theme.palette),
    label: resolveColorReference(chartRecipe.chrome.axisLabel, theme.palette),
    legend: resolveColorReference(chartRecipe.chrome.legendLabel, theme.palette),
    surface: resolveColorReference(chartRecipe.chrome.tooltipSurface, theme.palette),
    background: theme.colors.bg,
  };
}

/**
 * The chart's own width, read before the first paint: from onLayout alone the plot was empty for several frames
 * (2026-12-23). Until onLayout answers (`settled`) that width can still change, and such a change is not new data.
 */
function useWidth() {
  const chartRef = useRef<ComponentRef<typeof View>>(null);
  const { width, settled, onWidthLayout } = useContainerWidth(chartRef, undefined);
  const onLayout = useCallback((event: LayoutChangeEvent) => onWidthLayout(event.nativeEvent.layout.width), [onWidthLayout]);
  return { width: Math.round(width ?? 0), settled, onLayout, chartRef };
}

/**
 * Controlled/uncontrolled focus with a separate transient scrub index.
 *
 * An uncontrolled selection is a category, not a position: when the data changes it follows its label (and which of
 * equal labels) to the label's new index, so a re-ordered or extended bar morph keeps the reader's bar (Lucian 095).
 * When the label is gone the selection ends for good and `onFocusChange(null)` reports it, as a release does. It used
 * to stay stored while hidden, so a day picked in 7일 came back two periods later in 4주 after 13주 and 26주 had no such
 * day (2026-12-19 Utilverse trend screen). A product whose periods reuse a label for something else (the day "12. 13."
 * and the week "12. 13.") knows that, not the chart: it controls `focusIndex`.
 */
function useFocus({ focusIndex, defaultFocusIndex = null, onFocusChange, holdOnRelease = false }: FocusProps, fallback: number | null, categories?: readonly string[]) {
  const categoryKey = (index: number | null) => index === null || categories?.[index] === undefined ? null : JSON.stringify([categories[index], categories.slice(0, index).filter(value => value === categories[index]).length]);
  const [own, setOwn] = useState<Readonly<{ index: number | null; key: string | null }>>(() => ({ index: defaultFocusIndex, key: categoryKey(defaultFocusIndex) }));
  const [scrub, setScrub] = useState<number | null>(null);
  const last = useRef<number | null>(null);
  /** The settled index the current scrub started from, so a scrub the page scroll takes over leaves no trace. */
  const origin = useRef<Readonly<{ index: number | null }> | null>(null);
  const released = useRef(false);
  const mapped = categories && own.key !== null ? categories.findIndex((_, index) => categoryKey(index) === own.key) : own.index;
  if (mapped === -1) {
    // React's update-during-render pattern: the selection whose label is gone is dropped before anything is drawn.
    if (focusIndex === undefined) released.current = true;
    setOwn({ index: null, key: null });
  }
  const ownSelection = mapped === -1 ? null : mapped;
  const settled = focusIndex !== undefined ? (categories && (focusIndex === null || categories[focusIndex] === undefined) ? null : focusIndex) : ownSelection;
  const focus = scrub ?? settled ?? fallback;
  useEffect(() => {
    if (!released.current) return;
    released.current = false;
    onFocusChange?.(null, { scrubbing: false });
  }, [categories]);
  const set = useCallback((index: number | null, scrubbing: boolean) => {
    if (scrubbing) { origin.current ??= { index: settled }; setScrub(index); last.current = index; } else { origin.current = null; setScrub(null); if (focusIndex === undefined) setOwn({ index, key: categoryKey(index) }); }
    onFocusChange?.(index, { scrubbing });
  }, [focusIndex, onFocusChange, categories, settled]);
  const release = useCallback(() => set(holdOnRelease ? last.current : null, false), [set, holdOnRelease]);
  const cancel = useCallback(() => { if (origin.current) set(origin.current.index, false); }, [set]);
  return { focus, scrubbing: scrub !== null, set, release, cancel };
}

/** A finger still for this long, or moved sideways by the slop, means the chart and not the page. */
const SCRUB_HOLD_MS = 150;
const SCRUB_SLOP = 6;

/**
 * Tap, press-and-hold or horizontal drag. Vertical drags are released to the parent ScrollView so a
 * chart inside a scrolling screen never traps the page.
 *
 * Touch-down alone picks nothing: it used to, and the scroll that followed committed it, so flicking past a bar chart
 * left one bar selected and the others dimmed (2026-12-22 Yajalal team rank recording). A scroll now leaves the chart as
 * it was, and a tap picks on release.
 */
function useScrub(pick: (x: number, y: number) => number | null, onScrub: (index: number | null) => void, onEnd: () => void, onCancel: () => void) {
  const pickRef = useRef(pick); pickRef.current = pick;
  const scrubRef = useRef(onScrub); scrubRef.current = onScrub;
  const endRef = useRef(onEnd); endRef.current = onEnd;
  const cancelRef = useRef(onCancel); cancelRef.current = onCancel;
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(hold.current), []);
  return useMemo(() => {
    let active = false;
    /** Moved past the slop, so a release is no tap, even for a vertical drag no ScrollView took over. */
    let moved = false;
    let point = { x: 0, y: 0 };
    const read = (event: GestureResponderEvent) => { point = { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY }; };
    const scrub = () => { clearTimeout(hold.current); active = true; scrubRef.current(pickRef.current(point.x, point.y)); };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: (_, g) => Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderGrant: event => { active = moved = false; read(event); clearTimeout(hold.current); hold.current = setTimeout(scrub, SCRUB_HOLD_MS); },
      onPanResponderMove: (event, g) => {
        read(event);
        if (active || (Math.abs(g.dx) > SCRUB_SLOP && Math.abs(g.dx) > Math.abs(g.dy))) scrub();
        else if (Math.abs(g.dy) > SCRUB_SLOP) { moved = true; clearTimeout(hold.current); }
      },
      onPanResponderRelease: () => {
        clearTimeout(hold.current);
        if (!active && !moved) scrub();
        if (active) endRef.current();
      },
      onPanResponderTerminate: () => { clearTimeout(hold.current); if (active) cancelRef.current(); },
    }).panHandlers;
  }, []);
}

/**
 * The bubble over the cursor, as wide as its text and centred on `x` within the chart. It used to sit in a fixed 88pt box,
 * which cut any text longer than a date and a number ("12월 13일 · 열기 54" ended in "…", 2026-12-19 Utilverse trend
 * screen). Native cannot measure text before layout, so an unseen copy at the left edge (where the whole width is free)
 * reports the width, and the shown bubble takes that width and position.
 */
function CursorBubble({ x, width, text, surface, color }: { x: number; width: number; text: string; surface: string; color: string }) {
  const { tokens } = useHjmNativeTheme();
  const [box, setBox] = useState<number | null>(null);
  const copyRef = useRef<ComponentRef<typeof View>>(null);
  const fit = (measured: number) => setBox(Math.min(width, Math.ceil(measured)));
  useMeasureBeforePaint(copyRef, box === null, (frame) => fit(frame.width));
  const bubble = <View style={{ paddingHorizontal: spacing.xs, paddingVertical: spacing.xxs, borderRadius: tokens.radius.sm, backgroundColor: surface }}>
    <Text variant="caption" fontRole="ui" emphasis="medium" numberOfLines={1} style={{ color }}>{text}</Text>
  </View>;
  const hidden = { pointerEvents: "none", importantForAccessibility: "no-hide-descendants", accessibilityElementsHidden: true } as const;
  return <PhysicalLayer>
    <View ref={copyRef} {...hidden} onLayout={event => fit(event.nativeEvent.layout.width)} style={{ position: "absolute", top: 0, left: 0, maxWidth: width, opacity: 0 }}>{bubble}</View>
    {box !== null && <View {...hidden} style={{ position: "absolute", top: 0, left: Math.min(width - box, Math.max(0, x - box / 2)), width: box }}>{bubble}</View>}
  </PhysicalLayer>;
}

/** The font size ChartLabel draws; geometry reserves value-axis room from it (profile typography and text scale included). */
function useChartLabelFontSize(): number {
  const theme = useHjmNativeTheme();
  return theme.tokens.typography[chartRecipe.chrome.labelVariant].fontSize * theme.textScaling.scale;
}

function ChartLabel({ fontWeight, ...props }: Omit<React.ComponentProps<typeof SvgText>, "fontWeight"> & { fontWeight?: "400" | "500" | "600" | "700" | "800" }) {
  const theme = useHjmNativeTheme();
  const metrics = theme.tokens.typography[chartRecipe.chrome.labelVariant];
  const fontSize = useChartLabelFontSize();
  const face = useHjmTextFace({ fontRole: "ui", weight: fontWeight ?? metrics.fontWeight });
  return <SvgText {...props} {...(face.fontFamily ? { fontFamily: face.fontFamily } : {})} fontWeight={face.fontWeight ?? metrics.fontWeight} fontSize={fontSize} />;
}

/** Right-aligned value labels ending `axis.labelGap` before the plot, inside the gutter the geometry sized for them. */
function AxisLabels({ ticks, y, plotLeft, color, format }: { ticks: readonly number[]; y: (value: number) => number; plotLeft: number; color: string; format: (value: number) => string }) {
  return <>{ticks.map(tick => <ChartLabel key={tick} x={plotLeft - chartRecipe.axis.labelGap} y={y(tick) + 4} fill={color} textAnchor="end">{format(tick)}</ChartLabel>)}</>;
}

/**
 * The shape a chart draws while its data changes: `target` at once, or the frames of a 220 ms move from the shape on screen
 * to `target` (`prepare` gives the in-between shape for t in 0..1, or null for no move). Values, axes and accessibility
 * always come from the latest data; only the drawn shape is in between.
 *
 * Each frame is a React render. Until 2026-12-19 the frames went to the host with `setNativeProps`, which on Fabric
 * keeps two copies of a prop: React's node and the native one. Any React update of the shape for another prop during a
 * move (its opacity, its y when only the domain changed) copied the in-between native value into React's node, and a
 * later commit that did not touch the shape put that frozen value back on screen. Utilverse 추세 (QA rounds 31·32):
 * after a period change the bars stood where the previous period had them, or 94% of the way, until a bar was pressed.
 * React props are now the only writer; the frame cost stays bounded by the 200-bar and 1,024-point limits below.
 */
function useChartMotion<T>(target: T, signature: string, animate: boolean, settled: boolean, prepare: (from: T, to: T) => ((t: number) => T) | null): T {
  const reducedMotion = useHjmNativeTheme().environment.reducedMotion;
  const [frame, setFrame] = useState<Readonly<{ signature: string; value: T }> | null>(null);
  // A frame of an earlier move is never drawn over newer data: until this commit's effect starts the next move, the new
  // shape is drawn as it is.
  const shown = frame !== null && frame.signature === signature ? frame.value : target;
  const drawn = useRef<T | null>(null);
  // Before the effect below records this commit: the move starts from what the previous commit drew, a frame included.
  useLayoutEffect(() => {
    const before = drawn.current;
    const move = animate && !reducedMotion && before !== null && AppState.currentState === "active" ? prepare(before, target) : null;
    if (!move) { setFrame(null); return; }
    let id = 0, start: number | undefined;
    const paint = (t: number) => setFrame(t >= 1 ? null : { signature, value: move(t) });
    const tick = (now: number) => { start ??= now; const t = Math.min(1, (now - start) / 220); paint(1 - (1 - t) ** 3); if (t < 1) id = requestAnimationFrame(tick); };
    // A layout effect's update is drawn in the same frame, so the new data never shows before its move starts.
    paint(0); id = requestAnimationFrame(tick);
    // Frames stop in the background: settle on the new shape instead of resuming a stale move.
    const subscription = AppState.addEventListener("change", state => { if (state !== "active") { cancelAnimationFrame(id); paint(1); } });
    return () => { cancelAnimationFrame(id); subscription.remove(); };
  }, [signature, animate, reducedMotion]);
  // A shape drawn for a width that onLayout has not confirmed is not one to move from: the chart would open mid-morph.
  useLayoutEffect(() => { drawn.current = settled ? shown : null; });
  return shown;
}

type LineShape = Readonly<{ points: readonly { x: number; y: number }[]; lower?: readonly { x: number; y: number }[] | undefined; floor?: number | undefined }>;
function MotionLinePath({ points, lower, floor, curve, animate, settled, ...rest }: React.ComponentProps<typeof Path> & { settled: boolean; points: readonly { x: number; y: number }[]; lower?: readonly { x: number; y: number }[] | undefined; floor?: number | undefined; curve: ChartCurve; animate: boolean }) {
  const shape = useChartMotion<LineShape>({ points, lower, floor }, JSON.stringify([points, lower, floor, curve]), animate, settled, (before, target) => {
    // A bounded morph avoids multiplying frame work for dense historical datasets.
    if (target.points.length + before.points.length > 1024) return null;
    const morph = prepareChartLineMorph(before.points, target.points);
    if (!morph) return null;
    const lowerMorph = before.lower && target.lower ? prepareChartLineMorph(before.lower, target.lower) : null;
    const from = before.floor ?? target.floor;
    return t => ({ points: morph(t), lower: lowerMorph?.(t) ?? target.lower, floor: target.floor === undefined ? undefined : from! + (target.floor - from!) * t });
  });
  const d = shape.floor === undefined ? linePath(shape.points, curve) : areaPath(shape.points, shape.floor, curve, shape.lower);
  return <Path {...rest} d={d} />;
}
function MotionBar({ bar, animate, settled, vertical, layout, ...rest }: { settled: boolean; bar: ChartBar; animate: boolean; vertical: boolean; layout: ChartBarLayout; fill: string; opacity: number }) {
  const box = useChartMotion({ x: bar.x, y: bar.y, width: bar.width, height: bar.height }, `${bar.x},${bar.y},${bar.width},${bar.height}`, animate, settled, (before, target) =>
    before.x === target.x && before.y === target.y && before.width === target.width && before.height === target.height ? null
      : t => ({ x: before.x + (target.x - before.x) * t, y: before.y + (target.y - before.y) * t, width: before.width + (target.width - before.width) * t, height: before.height + (target.height - before.height) * t }));
  return <Path {...rest} d={chartBarPath(box, { radius: chartRecipe.bar.radius, vertical, layout, outerEnd: bar.outerEnd, negative: bar.value < 0 })} />;
}

type SummaryData = ReturnType<typeof resolveChartSummary>;
function FixedChartSummary({ data, colorOf, format, missingLabel, compact }: { compact?: boolean | undefined; data: SummaryData; colorOf: (series: ChartSeries, index: number) => string; format(value: number): string; missingLabel: string }) {
  return <View style={{ gap: chartRecipe.summary.gap }}>
    <Text variant={chartRecipe.summary.labelVariant} tone="muted">{`${data.label}${data.category === null ? "" : ` · ${data.category}`}`}</Text>
    <Text variant={compact ? chartRecipe.summary.compactValueVariant : chartRecipe.summary.valueVariant} emphasis="strong" numeric="tabular">{data.value === null ? missingLabel : format(data.value)}</Text>
    {data.items.length > 1 && <ChartLegend layout="stack" items={data.items.map(item => ({ id: item.series.id, label: item.series.label, color: colorOf(item.series, item.index), value: item.value === null ? missingLabel : format(item.value) }))} />}
  </View>;
}
function FixedChartExtremes({ data, labels, format }: { data: SummaryData; labels: { high: string; low: string }; format(value: number): string }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: chartRecipe.summary.gap }}>
    {data.high && <Text variant={chartRecipe.summary.labelVariant} tone="muted">{`${data.primary.label} · ${labels.high} ${data.high.category} ${format(data.high.value)}`}</Text>}
    {data.low && <Text variant={chartRecipe.summary.labelVariant} tone="muted">{`${data.primary.label} · ${labels.low} ${data.low.category} ${format(data.low.value)}`}</Text>}
  </View>;
}

/** Cartesian series legend: names and colors only, since values follow focus in the summary or cursor. */
function SeriesLegend({ series, colorOf }: Readonly<{ series: readonly ChartSeries[]; colorOf: (series: Readonly<{ color?: string | undefined }>, index: number) => string }>) {
  return <ChartLegend layout="inline" items={series.map((item, s) => ({ id: item.id, label: item.label, color: colorOf(item, s) }))} />;
}

// ---------------------------------------------------------------------------------------------
// LineChart
// ---------------------------------------------------------------------------------------------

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
  extremes?: Readonly<{ high: string; low: string }>;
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

export function LineChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height = chartRecipe.heights.regular, curve = "linear", missingConnection = "none", area, stacked = false, invert = false, domain, includeZero, referenceValue, extremes, summary, showLegend, showAxis = !!summary, valueAxis = false, ticks: tickOverride, cursorLabel, animateChanges = false, scrubEmphasis, tone, ...focusProps }: LineChartProps) {
  const palette = useChartPalette(tone, series.length), id = useId().replace(/[^a-zA-Z0-9]/g, ""), labelFontSize = useChartLabelFontSize();
  const { width, settled, onLayout, chartRef } = useWidth();
  const available = useMemo(() => observedIndices(series), [series]);
  const { focus, scrubbing, set, release, cancel } = useFocus({ ...focusProps, holdOnRelease: focusProps.holdOnRelease ?? !!summary }, available.at(-1) ?? null, categories);
  // The persistent cursor bubble occupies the top row. Reserve it in the geometry,
  // plus room below the low point, so neither extreme label is covered or clipped.
  const insets = useMemo(() => {
    const base = showAxis || valueAxis ? chartRecipe.insets.axis : chartRecipe.insets.plot;
    return {
      ...base,
      top: base.top + (!summary && focusProps.showFocusLabel ? spacing.xxxl : 0),
      bottom: !summary && extremes ? Math.max(base.bottom, spacing.lg) : base.bottom,
    };
  }, [showAxis, valueAxis, focusProps.showFocusLabel, !!extremes, !!summary]);
  const labelled = showAxis || valueAxis;
  const g = useMemo(() => width > 0 ? resolveLineGeometry({ categories, series, width, height, insets, invert, stacked, domain, includeZero,
    valueLabels: labelled ? { format: formatValue, fontSize: labelFontSize, ticks: tickOverride } : undefined,
  }) : null, [categories, series, width, height, insets, invert, stacked, domain, includeZero, labelled, formatValue, labelFontSize, tickOverride]);
  const handlers = useScrub(x => g ? nearestChartIndex(g.xs, x, available) : null, index => set(index, true), release, cancel);
  const showArea = area ?? series.length === 1;
  const reference = referenceValue === "first" ? series[0]?.values.find(isChartNumber) : referenceValue;
  const summaryData = summary ? resolveChartSummary(categories, series, focus, summary) : null;
  const marks = extremes && !summary && !scrubbing ? seriesExtremes(series[0]?.values ?? []) : null;
  const plot = <View accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel} accessibilityHint={describeChart(categories, series, formatValue, missingLabel)}
    accessibilityValue={{ text: focus === null ? missingLabel : `${categories[focus]} ${series.map(item => { const v = item.values[focus]; return isChartNumber(v) ? formatValue(v) : missingLabel; }).join(", ")}` }}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={event => set(stepChartIndex(available, focus, event.nativeEvent.actionName === "increment" ? 1 : -1), false)}
    ref={chartRef} onLayout={onLayout} style={{ height }} {...handlers}>
    {g && <Svg width={width} height={height} {...decorativeSvgAccessibility}>
      <Defs>{scrubEmphasis && <ClipPath id={`hjmScrub${id}`}><Rect x={scrubEmphasis === "after" && focus !== null ? g.xs[focus] ?? g.plot.left : g.plot.left} y={0} width={focus === null ? width : scrubEmphasis === "after" ? g.plot.right - (g.xs[focus] ?? g.plot.left) : (g.xs[focus] ?? g.plot.right) - g.plot.left} height={height} /></ClipPath>}{series.map((item, s) => <LinearGradient key={item.id} id={`hjmArea${id}${s}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={palette.seriesColor(item, s)} stopOpacity={chartRecipe.area.topOpacity} /><Stop offset="1" stopColor={palette.seriesColor(item, s)} stopOpacity={chartRecipe.area.bottomOpacity} /></LinearGradient>)}</Defs>
      {(tickOverride ?? g.ticks).map(tick => <Line key={tick} x1={g.plot.left} x2={g.plot.right} y1={g.y(tick)} y2={g.y(tick)} stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} />)}
      {labelled && <AxisLabels ticks={tickOverride ?? g.ticks} y={g.y} plotLeft={g.plot.left} color={palette.label} format={formatValue} />}
      {isChartNumber(reference) && <Line x1={g.plot.left} x2={g.plot.right} y1={g.y(reference)} y2={g.y(reference)} stroke={palette.label} strokeDasharray={[...chartRecipe.reference.dash]} strokeWidth={1} />}
      {g.paintOrder.map(s => {
        const item = series[s]!, color = palette.seriesColor(item, s), segments = splitSegments(g.plots[s]!);
        const lowerSegments = g.lower ? splitSegments(g.lower[s]!) : null;
        const context = item.emphasis === "context";
        const lineWidth = context ? chartRecipe.line.contextStrokeWidth : chartRecipe.line.strokeWidth;
        const dash = item.stroke === "dashed" ? { strokeDasharray: [...chartRecipe.line.dash] } : {};
        return <G key={item.id}>
          {/* Mark every observed edge next to missing periods, including leading/trailing gaps.
              Keep the marker at the observed x; the floor indicates absence, never zero. */}
          {missingConnection === "dotted" && segments.flatMap(segment => segment.filter((point, index) =>
            (index === 0 && point.index > 0) || (index === segment.length - 1 && point.index < categories.length - 1)
          )).map(point => <Line key={`gap${point.index}`} x1={point.x} y1={point.y} x2={point.x} y2={g.plot.bottom} stroke={color} strokeWidth={chartRecipe.line.strokeWidth} strokeDasharray={[...chartRecipe.line.missingDash]} strokeLinecap="round" opacity={chartRecipe.line.missingOpacity} />)}
          {/* A faint connector guides the eye only; nulls remain absent from values,
              focus navigation and area geometry. Never extrapolate beyond observations. */}
          {missingConnection === "bridge" && segments.slice(1).map((segment, index) => {
            const before = segments[index]!.at(-1)!, after = segment[0]!;
            return <Line key={`bridge${index}`} x1={before.x} y1={before.y} x2={after.x} y2={after.y} stroke={color} strokeWidth={chartRecipe.line.strokeWidth} strokeDasharray={[...chartRecipe.line.missingDash]} strokeLinecap="round" opacity={chartRecipe.line.missingOpacity} />;
          })}
          {(showArea || stacked) && !context && segments.map((segment, i) => <MotionLinePath animate={animateChanges} settled={settled} points={segment} floor={g.plot.bottom} curve={curve} lower={lowerSegments?.[i]} key={`a${i}`} fill={`url(#hjmArea${id}${s})`} />)}
          {segments.map((segment, i) => <G key={`l${i}`}>
            <MotionLinePath animate={animateChanges} settled={settled} points={segment} curve={curve} stroke={scrubEmphasis && focus !== null ? palette.label : color} strokeWidth={lineWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" {...dash} />
            {scrubEmphasis && focus !== null && <G clipPath={`url(#hjmScrub${id})`}><MotionLinePath animate={animateChanges} settled={settled} points={segment} curve={curve} stroke={color} strokeWidth={lineWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" {...dash} /></G>}
          </G>)}
          {segments.filter(segment => segment.length === 1).map(segment => <Circle key={`d${segment[0]!.index}`} cx={segment[0]!.x} cy={segment[0]!.y} r={3} fill={color} />)}
          {g.lowSample[s]!.map(point => point && <Circle key={`s${point.index}`} cx={point.x} cy={point.y} r={chartRecipe.line.lowSampleRadius} fill={palette.background} stroke={color} strokeWidth={chartRecipe.line.lowSampleStrokeWidth} />)}
        </G>;
      })}
      {focus !== null && <>
        <Line x1={g.xs[focus]!} x2={g.xs[focus]!} y1={g.plot.top - 4} y2={g.plot.bottom} stroke={palette.label} strokeWidth={chartRecipe.cursor.strokeWidth} {...(scrubbing ? {} : { strokeDasharray: [...chartRecipe.cursor.dash] })} />
        {g.paintOrder.map(s => {
          const item = series[s]!, color = palette.seriesColor(item, s), low = g.lowSample[s]![focus], p = g.plots[s]![focus] ?? low;
          if (!p) return null;
          // Context lines mark the focused month without a halo; a low-sample point stays hollow.
          const context = item.emphasis === "context";
          return <G key={item.id}>{!context && <Circle cx={p.x} cy={p.y} r={chartRecipe.line.focusHaloRadius} fill={color} opacity={chartRecipe.line.focusHaloOpacity} />}<Circle cx={p.x} cy={p.y} r={context ? chartRecipe.line.contextPointRadius : chartRecipe.line.pointRadius} fill={low ? palette.background : color} stroke={low ? color : palette.background} strokeWidth={low ? chartRecipe.line.lowSampleStrokeWidth : 2} /></G>;
        })}
      </>}
      {marks && extremes && ([[marks.max, extremes.high], [marks.min, extremes.low]] as const).filter(([index], i) => i === 0 || index !== marks.max).map(([index, label]) => {
        const p = g.plots[0]![index];
        // Opposite sides of the extrema keep labels apart even when a fixed rank domain packs
        // both points into the top of the plot. Inversion swaps which numeric extreme is higher.
        const above = index === (invert ? marks.min : marks.max);
        return p ? <ChartLabel key={label} x={Math.min(g.plot.right - 4, Math.max(g.plot.left + 4, p.x))} y={Math.max(10, Math.min(height - 2, p.y + (above ? -10 : 16)))} fontWeight={textRecipe.emphasis.medium} fill={palette.label} textAnchor={p.x < width * 0.2 ? "start" : p.x > width * 0.8 ? "end" : "middle"}>{`${label} ${formatValue(p.value)}`}</ChartLabel> : null;
      })}
      {showAxis && resolveChartCategoryLabels(categories, g.xs, [0, width], labelFontSize).map(({ index, x }) => <ChartLabel key={index} x={x} y={height - 4} fill={palette.label} textAnchor="middle">{categories[index]}</ChartLabel>)}
    </Svg>}
    {g && !summary && (scrubbing || focusProps.showFocusLabel) && focus !== null && <CursorBubble x={g.xs[focus]!} width={width} text={cursorLabel?.(focus) ?? categories[focus]!} surface={palette.surface} color={palette.legend} />}
  </View>;
  if (summaryData) return <View style={{ gap: chartRecipe.summary.gap }}>
    <FixedChartSummary compact={summary?.compact} data={summaryData} colorOf={palette.seriesColor} format={formatValue} missingLabel={missingLabel} />
    {plot}
    {extremes && <FixedChartExtremes data={summaryData} labels={extremes} format={formatValue} />}
  </View>;
  return (showLegend ?? series.length > 1) ? <View style={{ gap: chartRecipe.summary.gap }}><SeriesLegend series={series} colorOf={palette.seriesColor} />{plot}</View> : plot;
}

// ---------------------------------------------------------------------------------------------
// BarChart
// ---------------------------------------------------------------------------------------------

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

export function BarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, orientation = "vertical", layout = "grouped", domain, summary, showLegend, showAxis = !!summary, showValues = false, cursorLabel, animateChanges = false, tone, ...focusProps }: BarChartProps) {
  const palette = useChartPalette(tone, series.length), labelFontSize = useChartLabelFontSize();
  // What the bars stand on: a card's or sheet's surface, or the canvas.
  const raised = useContext(RaisedSurfaceContext), framed = useContext(SurfaceFrameContext) !== null;
  const ground = raised || framed ? palette.theme.colors.surface : palette.background;
  const { width, settled, onLayout, chartRef } = useWidth();
  const vertical = orientation === "vertical";
  // Horizontal bars grow with the category count so labels never overlap (gifted-charts horizontal mode).
  const resolvedHeight = height ?? (vertical ? chartRecipe.heights.regular : Math.max(chartRecipe.heights.compact, categories.length * 36 + spacing.lg));
  const available = useMemo(() => observedIndices(series), [series]);
  const { focus, scrubbing, set, release, cancel } = useFocus({ ...focusProps, holdOnRelease: true }, summary ? available.at(-1) ?? null : null, categories);
  const summaryData = summary ? resolveChartSummary(categories, series, focus, summary) : null;
  // The persistent bubble over a pressed vertical bar takes the top row, reserved as LineChart's is: drawn over the plot
  // it covered the top grid line and the tallest bar (2026-12-19 Utilverse trend screen, QA round 30).
  const bubbleRow = vertical && !summary && focusProps.showFocusLabel ? spacing.xxxl : 0;
  const insets = useMemo(() => vertical
    ? (showAxis ? { ...chartRecipe.insets.axis, top: chartRecipe.insets.axis.top + bubbleRow } : { ...chartRecipe.insets.plot, top: chartRecipe.insets.plot.top + bubbleRow, bottom: spacing.lg })
    // Horizontal: the geometry sizes the category label gutter (categoryLabels) and the value label gutter on the right.
    : { top: spacing.xs, right: spacing.sm, bottom: spacing.xs, left: spacing.xs }, [vertical, showAxis, bubbleRow]);
  const valueAxis = showAxis && vertical;
  // Horizontal value labels past the bar ends: the geometry sizes the right gutter to the widest one (barEndGutter).
  const endLabels = showValues && !vertical;
  const g = useMemo(() => width > 0 ? resolveBarGeometry({ categories, series, width, height: resolvedHeight, insets, orientation, layout, domain,
    valueLabels: valueAxis ? { format: formatValue, fontSize: labelFontSize } : undefined,
    barValueLabels: showValues ? { format: formatValue, fontSize: labelFontSize } : undefined,
    // Vertical: room for the end labels to sit centred on their bars; horizontal: the left gutter for the names.
    categoryLabels: { fontSize: labelFontSize },
  }) : null, [categories, series, width, resolvedHeight, insets, orientation, layout, domain, valueAxis, showValues, formatValue, labelFontSize]);
  const categoryKeys = useMemo(() => {
    const occurrences = new Map<string, number>();
    return categories.map(label => { const occurrence = occurrences.get(label) ?? 0; occurrences.set(label, occurrence + 1); return JSON.stringify([label, occurrence]); });
  }, [categories]);
  const handlers = useScrub((x, y) => g ? nearestChartIndex(g.centers, vertical ? x : y, available) : null, index => set(index, true), release, cancel);
  const barPaint = (color: string, active: boolean) => {
    const rest = active ? color : resolveChartRestFill(color, ground);
    return rest === null ? { fill: color, opacity: chartRecipe.bar.restOpacity } : { fill: rest, opacity: 1 };
  };
  const plot = <View accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel} accessibilityHint={describeChart(categories, series, formatValue, missingLabel)}
    accessibilityValue={{ text: focus === null ? "" : `${categories[focus]} ${series.map(item => { const v = item.values[focus]; return isChartNumber(v) ? formatValue(v) : missingLabel; }).join(", ")}` }}
    accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={event => set(stepChartIndex(available, focus, event.nativeEvent.actionName === "increment" ? 1 : -1), false)}
    ref={chartRef} onLayout={onLayout} style={{ height: resolvedHeight }} {...handlers}>
    {g && <Svg width={width} height={resolvedHeight} {...decorativeSvgAccessibility}>
      {/* Horizontal bars have no tick labels, so beside printed values the lines say nothing and run through the figures. */}
      {!endLabels && g.ticks.map(tick => vertical
        ? <Line key={tick} x1={g.plot.left} x2={g.plot.right} y1={g.value(tick)} y2={g.value(tick)} stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} />
        : <Line key={tick} y1={g.plot.top} y2={g.plot.bottom} x1={g.value(tick)} x2={g.value(tick)} stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} />)}
      {valueAxis && <AxisLabels ticks={g.ticks} y={g.value} plotLeft={g.plot.left} color={palette.label} format={formatValue} />}
      {g.bars.map(bar => <MotionBar key={`${series[bar.seriesIndex]!.id}-${categoryKeys[bar.index]}`} bar={bar} animate={animateChanges && g.bars.length <= 200} settled={settled} vertical={vertical} layout={layout} {...barPaint(palette.seriesColor(series[bar.seriesIndex]!, bar.seriesIndex), focus === null || focus === bar.index)} />)}
      {showValues && layout === "grouped" && g.valueLabelsFit && g.bars.map(bar => <ChartLabel key={`v${bar.seriesIndex}-${bar.index}`} x={vertical ? bar.x + bar.width / 2 : bar.x + bar.width + chartRecipe.bar.valueGap} y={vertical ? bar.y - chartRecipe.bar.valueGap : bar.y + bar.height / 2 + 4} fontWeight={textRecipe.emphasis.medium} fill={palette.legend} textAnchor={vertical ? "middle" : "start"}>{formatValue(bar.value)}</ChartLabel>)}
      {/* Stack totals, as on Web: showValues on a stacked bar labels each stack's total at its end (Native drew none). */}
      {showValues && layout === "stacked" && categories.map((_, i) => {
        if (!available.includes(i)) return null;
        const total = series.reduce((sum, item) => sum + (isChartNumber(item.values[i]) ? item.values[i]! : 0), 0);
        const end = g.value(Math.max(0, ...stackValues(series).map(row => row[i]?.[1] ?? 0)));
        return <ChartLabel key={`total${i}`} x={vertical ? g.centers[i]! : end + chartRecipe.bar.valueGap} y={vertical ? end - 4 : g.centers[i]! + 4} fontWeight={textRecipe.emphasis.medium} fill={palette.legend} textAnchor={vertical ? "middle" : "start"}>{formatValue(total)}</ChartLabel>;
      })}
      {/* Vertical bars label the categories that fit (resolveChartCategoryLabels: a fixed one-in-n/12 rule overlapped 26–28
          bars, 2026-12-19), each centred on its bar within the whole width the geometry left for the ends.
          Horizontal bars keep every name: their rows grow with the count. */}
      {vertical
        ? resolveChartCategoryLabels(categories, g.centers, [0, width], labelFontSize).map(({ index: i, x }) => <ChartLabel key={categoryKeys[i]} x={x} y={resolvedHeight - 4} fill={focus === i ? palette.legend : palette.label} textAnchor="middle">{categories[i]}</ChartLabel>)
        : categories.map((category, i) => <ChartLabel key={categoryKeys[i]} x={g.plot.left - chartRecipe.bar.categoryGap} y={g.centers[i]! + 4} fill={focus === i ? palette.legend : palette.label} textAnchor="end">{fitChartLabel(category, labelFontSize, g.categoryLabelWidth)}</ChartLabel>)}
    </Svg>}
    {g && !summary && (scrubbing || focusProps.showFocusLabel) && focus !== null && vertical && <CursorBubble x={g.centers[focus]!} width={width} text={cursorLabel?.(focus) ?? `${categories[focus]} ${series.map(item => { const v = item.values[focus]; return isChartNumber(v) ? formatValue(v) : missingLabel; }).join(" · ")}`} surface={palette.surface} color={palette.legend} />}
  </View>;
  if (summaryData) return <View style={{ gap: chartRecipe.summary.gap }}>
    <FixedChartSummary compact={summary?.compact} data={summaryData} colorOf={palette.seriesColor} format={formatValue} missingLabel={missingLabel} />
    {plot}
  </View>;
  return (showLegend ?? series.length > 1) ? <View style={{ gap: chartRecipe.summary.gap }}><SeriesLegend series={series} colorOf={palette.seriesColor} />{plot}</View> : plot;
}

// ---------------------------------------------------------------------------------------------
// Legend, Pie, Radar, Scatter, Sparkline
// ---------------------------------------------------------------------------------------------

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
  exclusion?: Readonly<{ excludedIds: readonly string[]; onToggle: (id: string) => void; label: (item: ChartLegendItem, included: boolean) => string }>;
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** `stack` (default): one row per series. `inline`: entries flow on a line and wrap (chartRecipe.legend.layouts). */
  layout?: ChartLegendLayout;
}>;
export function ChartLegend({ items, selectedId, onSelect, exclusion, layout = "stack" }: ChartLegendProps) {
  const palette = useChartPalette();
  validateChartLegendLayout(layout);
  const legend = chartRecipe.legend;
  const inline = layout === "inline";
  const rootStyle = inline
    ? { flexDirection: "row", flexWrap: "wrap", alignItems: "center", rowGap: legend.layouts.inline.rowGap, columnGap: legend.layouts.inline.columnGap } as const
    : { gap: legend.layouts.stack.rowGap } as const;
  return <View style={rootStyle}>{items.map(item => {
    // Inline entries size to their content and wrap as a whole; stacked rows take the width and end-align the value.
    // An entry that selects is a press target, so it keeps the full touch height in both layouts, as on Web.
    const content = <View style={{ flexDirection: "row", alignItems: "center", gap: legend.itemGap, ...(onSelect ? { minHeight: control.minTouchTarget } : inline ? {} : { minHeight: legend.layouts.stack.rowMinHeight }), opacity: selectedId && selectedId !== item.id ? legend.dimmedOpacity : 1 }}>
      <View style={{ width: legend.swatch.size, height: legend.swatch.size, borderRadius: legend.swatch.radius, backgroundColor: item.color, ...(item.outlineColor === undefined ? {} : { borderWidth: stroke.subtle, borderColor: item.outlineColor }) }} />
      {/* Inline: shrink beside the swatch so a long label wraps inside the row; at its natural width the label plus the
          swatch overran the legend (2026-10-23 flex audit). */}
      <Text variant="body" {...(inline ? { layoutStyle: { flexShrink: 1 } } : { layoutStyle: { flex: 1 }, numberOfLines: 1 })}>{item.label}</Text>
      {item.value !== undefined && <Text variant="label" fontRole="ui" emphasis="medium" style={{ color: palette.legend, fontVariant: ["tabular-nums"] }}>{item.value}</Text>}
    </View>;
    const selection = onSelect ? <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: selectedId === item.id }} accessibilityLabel={`${item.label}${item.value ? ` ${item.value}` : ""}`} onPress={() => onSelect(selectedId === item.id ? null : item.id)}>{content}</Pressable>
      : <View key={item.id} accessible accessibilityLabel={`${item.label}${item.value ? ` ${item.value}` : ""}`}>{content}</View>;
    // The mark, not its 44 target, starts on the legend's edge, as on Web.
    return exclusion ? <View key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}><Pressable style={{ minHeight: control.minTouchTarget, minWidth: control.minTouchTarget, marginHorizontal: (selectionControlRecipe.sizes.small.control - control.minTouchTarget) / 2, alignItems: "center", justifyContent: "center" }} accessibilityRole="checkbox" accessibilityState={{ checked: !exclusion.excludedIds.includes(item.id) }} accessibilityLabel={exclusion.label(item, !exclusion.excludedIds.includes(item.id))} onPress={() => exclusion.onToggle(item.id)}><SelectionMark size="small" checked={!exclusion.excludedIds.includes(item.id)} /></Pressable><View style={inline ? {} : { flex: 1 }}>{selection}</View></View> : selection;
  })}</View>;
}

export type PieDatum = Readonly<{ id: string; label: string; value: number | null; color?: string }>;
export type PieChartProps = Readonly<{
  data: readonly PieDatum[];
  accessibilityLabel: string;
  formatValue: (value: number) => string;
  donut?: boolean;
  size?: number;
  centerContent?: ReactNode | ((summary: PieVisibilitySummary) => ReactNode);
  /** Controlled denominator filtering, independent of selectedId emphasis. */
  exclusion?: Readonly<{ excludedIds: readonly string[]; onExcludedIdsChange: (ids: readonly string[]) => void; label: (datum: PieDatum, included: boolean) => string }>;
  selectedId?: string | null;
  defaultSelectedId?: string | null;
  onSelect?: (id: string | null) => void;
  showLegend?: boolean;
}>;
export function PieChart({ data, accessibilityLabel, formatValue, donut = true, size = 180, centerContent, selectedId, defaultSelectedId = null, onSelect, showLegend = true, exclusion }: PieChartProps) {
  const palette = useChartPalette();
  const [own, setOwn] = useState<string | null>(defaultSelectedId);
  const candidate = selectedId !== undefined ? selectedId : own;
  const selected = candidate !== null && exclusion?.excludedIds.includes(candidate) ? null : candidate;
  const select = (id: string | null) => { if (selectedId === undefined) setOwn(id); onSelect?.(id); };
  const radius = size / 2 - 6, inner = donut ? radius * chartRecipe.pie.donutRatio : 0;
  const visibility = resolvePieVisibility(data, exclusion?.excludedIds);
  const slices = resolvePieGeometry(visibility.values, { cx: size / 2, cy: size / 2, radius, innerRadius: inner });
  const center = typeof centerContent === "function" ? centerContent(visibility) : centerContent;
  const legendExclusion = exclusion ? { excludedIds: exclusion.excludedIds, label: (item: ChartLegendItem, included: boolean) => exclusion.label(data.find(datum => datum.id === item.id)!, included),
    onToggle: (id: string) => exclusion.onExcludedIdsChange(exclusion.excludedIds.includes(id) ? exclusion.excludedIds.filter(key => key !== id) : [...exclusion.excludedIds, id]) } : undefined;
  const colorOf = (index: number) => data[index]!.color ?? palette.seriesColor({}, index);
  const percent = (index: number): number | undefined => slices.find(slice => slice.index === index)?.percent;
  const summary = data.map((d, i) => exclusion?.excludedIds.includes(d.id) ? "" : `${d.label} ${isChartNumber(d.value) ? formatValue(d.value) : ""}${percent(i) !== undefined ? ` (${Math.round(percent(i)!)}%)` : ""}`).filter(Boolean).join(", ");
  return <View style={{ gap: spacing.md }}>
    <View accessible accessibilityRole="image" accessibilityLabel={`${accessibilityLabel}. ${summary}`} style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size} {...decorativeSvgAccessibility}>
        {slices.map(slice => <Path key={slice.index} d={slice.path} fill={colorOf(slice.index)} opacity={selected && data[slice.index]!.id !== selected ? 0.35 : 1} {...(onSelect || selectedId !== undefined ? { onPress: () => select(data[slice.index]!.id === selected ? null : data[slice.index]!.id) } : {})} />)}
        {slices.filter(slice => !donut && slice.percent >= chartRecipe.pie.minLabelPercent * 2).map(slice => {
          const label = `${Math.round(slice.percent)}%`;
          const metrics = palette.theme.tokens.typography[chartRecipe.chrome.labelVariant];
          const fontSize = metrics.fontSize * palette.theme.textScaling.scale;
          const labelWidth = label.length * fontSize + spacing.xxs * 2;
          const labelHeight = metrics.lineHeight * palette.theme.textScaling.scale + spacing.xxs;
          return <G key={`t${slice.index}`} pointerEvents="none">
            <Rect x={slice.centroid.x - labelWidth / 2} y={slice.centroid.y - labelHeight / 2} width={labelWidth} height={labelHeight} rx={palette.theme.tokens.radius.sm} fill={resolveColorReference(chartRecipe.chrome.labelSurface, palette.theme.palette)} />
            <ChartLabel x={slice.centroid.x} y={slice.centroid.y + fontSize * 0.35} fontWeight={textRecipe.emphasis.medium} fill={resolveColorReference(chartRecipe.chrome.labelContent, palette.theme.palette)} textAnchor="middle">{label}</ChartLabel>
          </G>;
        })}
      </Svg>
      {donut && center != null && <View pointerEvents="none" style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center" }}>{center}</View>}
    </View>
    {showLegend && <ChartLegend items={data.map((d, i) => ({ id: d.id, label: d.label, color: colorOf(i), value: isChartNumber(d.value) ? `${formatValue(d.value)}${percent(i) !== undefined ? ` · ${Math.round(percent(i)!)}%` : ""}` : "—" }))} selectedId={selected} {...(legendExclusion ? { exclusion: legendExclusion } : {})} {...(onSelect || selectedId !== undefined ? { onSelect: select } : {})} />}
  </View>;
}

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
export function RadarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, domain, levels = chartRecipe.radar.levels, size = 240, showLegend }: RadarChartProps) {
  const palette = useChartPalette();
  validateChartSeries(categories, series);
  // `size` is the height, the polygon and the width the chart asks of its parent; the names may use all the width it is
  // given (same rule as Web). The spacer asks for `size`, so drawing wider never changes the layout around it.
  const { width: placed, onLayout, chartRef } = useWidth();
  const width = placed || size, center = width / 2;
  const pad = 44, radius = size / 2 - pad, labelFontSize = useChartLabelFontSize();
  const single = series.length === 1 ? series[0] : undefined;
  const g = resolveRadarGeometry({ categories, series, cx: center, cy: size / 2, radius, levels, ...(domain ? { domain } : {}),
    axisLabels: { width, fontSize: labelFontSize, ...(single ? { values: single.values.map(value => isChartNumber(value) ? formatValue(value) : missingLabel) } : {}) } });
  return <View style={{ gap: spacing.sm }}>
    <View ref={chartRef} onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={`${accessibilityLabel}. ${describeChart(categories, series, formatValue, missingLabel)}`} style={{ height: size }}>
      <View style={{ width: size, maxWidth: "100%", height: size }} />
      {placed > 0 && <Svg width={width} height={size} style={{ position: "absolute", top: 0, left: 0 }} {...decorativeSvgAccessibility}>
        {g.rings.map((ring, i) => <Path key={i} d={ring} fill="none" stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} />)}
        {g.axes.map(axis => <Line key={axis.index} x1={center} y1={size / 2} x2={axis.end.x} y2={axis.end.y} stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} />)}
        {g.polygons.map(polygon => { const color = palette.seriesColor(series[polygon.seriesIndex]!, polygon.seriesIndex); return <G key={polygon.seriesIndex}>
          <Path d={polygon.path} fill={color} fillOpacity={chartRecipe.radar.fillOpacity} stroke={color} strokeWidth={chartRecipe.radar.strokeWidth} strokeLinejoin="round" />
          {polygon.points.map(p => p.value !== null && <Circle key={p.index} cx={p.x} cy={p.y} r={3} fill={color} />)}
        </G>; })}
        {g.axes.map(axis => { const first = series[0]?.values[axis.index]; return <G key={`l${axis.index}`}>
          <ChartLabel x={axis.labelAt.x} y={axis.labelAt.y} fontWeight={textRecipe.emphasis.medium} fill={palette.legend} textAnchor={axis.anchor}>{axis.drawnLabel}</ChartLabel>
          {series.length === 1 && <ChartLabel x={axis.labelAt.x} y={axis.labelAt.y + chartRecipe.radar.valueLine} fill={palette.label} textAnchor={axis.anchor}>{isChartNumber(first) ? formatValue(first) : missingLabel}</ChartLabel>}
        </G>; })}
      </Svg>}
    </View>
    {(showLegend ?? series.length > 1) && <ChartLegend items={series.map((item, s) => ({ id: item.id, label: item.label, color: palette.seriesColor(item, s) }))} />}
  </View>;
}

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
export function ScatterChart({ points, accessibilityLabel, xLabel, yLabel, formatX, formatY, height = chartRecipe.heights.tall, seriesLabels, focusId, onFocusChange }: ScatterChartProps) {
  const palette = useChartPalette(), labelFontSize = useChartLabelFontSize();
  const { width, onLayout, chartRef } = useWidth();
  const [own, setOwn] = useState<string | null>(null);
  const focused = focusId !== undefined ? focusId : own;
  const choose = (id: string | null) => { if (focusId === undefined) setOwn(id); onFocusChange?.(id); };
  const g = useMemo(() => width > 0 ? resolveScatterGeometry({ points, width, height, yLabels: { format: formatY, fontSize: labelFontSize } }) : null, [points, width, height, formatY, labelFontSize]);
  const ordered = useMemo(() => [...points].sort((a, b) => a.x - b.x || a.y - b.y), [points]);
  const origin = useRef<Readonly<{ id: string | null }> | null>(null);
  const handlers = useScrub((x, y) => { const index = g ? nearestScatterPoint(g.points, x, y) : null; return index; }, index => { if (index !== null) { origin.current ??= { id: focused }; choose(points[index]!.id); } },
    () => { origin.current = null; }, () => { if (origin.current) choose(origin.current.id); origin.current = null; });
  const focusPoint = g?.points.find(p => p.id === focused);
  return <View style={{ gap: spacing.sm }}>
    <View accessible accessibilityRole="adjustable" accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: focusPoint ? `${focusPoint.label}, ${xLabel} ${formatX(focusPoint.x)}, ${yLabel} ${formatY(focusPoint.y)}` : `${points.length}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={event => {
        const at = ordered.findIndex(p => p.id === focused), next = ordered[Math.min(ordered.length - 1, Math.max(0, (at < 0 ? -1 : at) + (event.nativeEvent.actionName === "increment" ? 1 : -1)))];
        if (next) choose(next.id);
      }} ref={chartRef} onLayout={onLayout} style={{ height }} {...handlers}>
      {g && <Svg width={width} height={height} {...decorativeSvgAccessibility}>
        {g.yTicks.map(tick => { const y = g.plot.bottom - (tick - g.yDomain[0]) / ((g.yDomain[1] - g.yDomain[0]) || 1) * (g.plot.bottom - g.plot.top); return <G key={`y${tick}`}><Line x1={g.plot.left} x2={g.plot.right} y1={y} y2={y} stroke={palette.grid} strokeWidth={chartRecipe.chrome.gridWidth} /><ChartLabel x={g.plot.left - chartRecipe.axis.labelGap} y={y + 4} fill={palette.label} textAnchor="end">{formatY(tick)}</ChartLabel></G>; })}
        {g.xTicks.map(tick => { const x = g.plot.left + (tick - g.xDomain[0]) / ((g.xDomain[1] - g.xDomain[0]) || 1) * (g.plot.right - g.plot.left); return <ChartLabel key={`x${tick}`} x={x} y={height - 4} fill={palette.label} textAnchor="middle">{formatX(tick)}</ChartLabel>; })}
        {g.points.map(p => <Circle key={p.id} cx={p.px} cy={p.py} r={p.id === focused ? chartRecipe.scatter.focusRadius : chartRecipe.scatter.radius} fill={palette.seriesColor({}, p.seriesIndex ?? 0)} opacity={focused && p.id !== focused ? 0.45 : 0.9} stroke={p.id === focused ? palette.background : "none"} strokeWidth={2} />)}
      </Svg>}
      {g && focusPoint && <CursorBubble x={focusPoint.px} width={width} text={`${focusPoint.label} · ${formatX(focusPoint.x)} / ${formatY(focusPoint.y)}`} surface={palette.surface} color={palette.legend} />}
    </View>
    {/* Axis direction marks are Lucide arrows beside the axis names; axes do not mirror in RTL. */}
    <View style={{ direction: "ltr", flexDirection: "row", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xxs }}><Text variant="caption" tone="muted">{yLabel}</Text><LucideGlyph icon={ArrowUp} size={glyph.xs} color={palette.label} /></View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xxs }}><Text variant="caption" tone="muted">{xLabel}</Text><LucideGlyph icon={ArrowRight} size={glyph.xs} color={palette.label} /></View>
    </View>
    {seriesLabels && seriesLabels.length > 1 && <ChartLegend items={seriesLabels.map((label, i) => ({ id: String(i), label, color: palette.seriesColor({}, i) }))} />}
  </View>;
}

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
export function Sparkline({ values, color, invert = false, domain, width = chartRecipe.sparkline.width, height = chartRecipe.sparkline.height, accessibilityLabel, missingConnection = "bridge", tone }: SparklineProps) {
  const palette = useChartPalette(tone, 1), id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const stroke = color ?? palette.seriesColor({}, 0);
  const pad = chartRecipe.sparkline.padding;
  const g = resolveLineGeometry({ categories: values.map((_, i) => String(i)), series: [{ id: "s", label: "s", values }], width, height, insets: { top: pad, right: pad, bottom: pad, left: pad }, invert, domain });
  const segments = splitSegments(g.plots[0]!);
  const svg = <Svg width={width} height={height} {...decorativeSvgAccessibility}>
    <Defs><LinearGradient id={`hjmSpark${id}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={stroke} stopOpacity={0.28} /><Stop offset="1" stopColor={stroke} stopOpacity={0} /></LinearGradient></Defs>
    {segments.map((segment, i) => <Path key={`a${i}`} d={areaPath(segment, height)} fill={`url(#hjmSpark${id})`} />)}
    {/* At 72×28 a broken trend reads as a rendering fault, so gaps get the LineChart bridge guide by default
        (2026-11-06 review). Values stay null: no area or point is invented and nothing is extrapolated. */}
    {missingConnection === "bridge" && segments.slice(1).map((segment, i) => {
      const before = segments[i]!.at(-1)!, after = segment[0]!;
      return <Line key={`b${i}`} x1={before.x} y1={before.y} x2={after.x} y2={after.y} stroke={stroke} strokeWidth={chartRecipe.sparkline.strokeWidth} strokeDasharray={[...chartRecipe.line.missingDash]} strokeLinecap="round" opacity={chartRecipe.line.missingOpacity} />;
    })}
    {segments.map((segment, i) => <Path key={`l${i}`} d={linePath(segment)} stroke={stroke} strokeWidth={chartRecipe.sparkline.strokeWidth} fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
    {/* A single observation between gaps has no path length, so it would vanish without a dot. */}
    {segments.filter(segment => segment.length === 1).map(segment => <Circle key={`d${segment[0]!.index}`} cx={segment[0]!.x} cy={segment[0]!.y} r={chartRecipe.sparkline.strokeWidth} fill={stroke} />)}
  </Svg>;
  return accessibilityLabel
    ? <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>{svg}</View>
    : <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">{svg}</View>;
}
