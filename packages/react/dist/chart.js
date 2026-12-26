"use client";
import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { isBrowserChord } from "./internal/key-chord.js";
import { CheckGlyph } from "./internal/lucide-glyph.js";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, } from "react";
import { resolveDatavizSeriesColor } from "@hjmds/design-contracts/dataviz";
import { resolveChartSummary, resolveChartCategoryLabels, prepareChartLineMorph, areaPath, chartRecipe, validateChartLegendLayout, describeChart, fitChartLabel, isChartNumber, linePath, nearestChartIndex, nearestScatterPoint, observedIndices, resolveBarGeometry, resolveLineGeometry, resolvePieGeometry, resolvePieVisibility, resolveRadarGeometry, resolveScatterGeometry, scaleLinear, seriesExtremes, splitSegments, stackValues, stepChartIndex, usesChartBrandSeries, validateChartSeries, chartBarPath, } from "@hjmds/design-contracts/components/chart";
import { glyph, spacing, typography } from "@hjmds/design-contracts/foundations";
import { useOptionalHjmTheme } from "./provider.js";
import { classNames } from "./internal.js";
import { ArrowRight, ArrowUp } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { isolateValue } from "./internal/isolate-value.js";
/*
 * Web chart renderers (2026-10-14). Geometry, domains, stacking, gaps and the text alternative come
 * from `@hjmds/design-contracts/components/chart`; this file only paints plain SVG and translates
 * pointer/keyboard input into the contract's focus index. Prop names mirror
 * `@hjmds/react-native/chart` so products write one chart description for both surfaces.
 * Interaction follows react-native-wagmi-charts (press-and-drag cursor, release returns to the
 * latest value) with pointer events and `touch-action: pan-y` so vertical page scrolling still wins.
 * Optional data morphing updates SVG hosts directly and respects reduced motion.
 */
// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------
function kebab(value) {
    return value.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
/**
 * Chrome colors stay recipe references resolved through the provider's CSS variables, so a theme
 * switch repaints without re-rendering and the recipe (not styles.css) owns the choice.
 */
function cssColor(reference) {
    const name = reference.source === "theme"
        ? `--hjm-color-${kebab(reference.key)}`
        : reference.source === "accent" ? `--hjm-accent-${kebab(reference.key)}` : `--hjm-accent-fill-${kebab(reference.key)}`;
    return reference.alpha === undefined || reference.alpha === 1
        ? `var(${name})`
        : `color-mix(in srgb, var(${name}) ${Math.round(reference.alpha * 100)}%, transparent)`;
}
const chrome = chartRecipe.chrome;
const chromeStyle = {
    "--hjm-chart-axis-line": cssColor(chrome.axisLine),
    "--hjm-chart-axis-label": cssColor(chrome.axisLabel),
    "--hjm-chart-grid-line": cssColor(chrome.gridLine),
    "--hjm-chart-grid-width": `${chrome.gridWidth}px`,
    "--hjm-chart-legend-label": cssColor(chrome.legendLabel),
    "--hjm-chart-tooltip-surface": cssColor(chrome.tooltipSurface),
    "--hjm-chart-tooltip-border": cssColor(chrome.tooltipBorder),
    "--hjm-chart-tooltip-content": cssColor(chrome.tooltipContent),
    "--hjm-chart-label-surface": cssColor(chrome.labelSurface),
    "--hjm-chart-label-content": cssColor(chrome.labelContent),
};
/**
 * `tone` and the series count decide whether the one series takes the brand ink (`usesChartBrandSeries`). The brand ink
 * is the provider's CSS variable, as the chrome colours, so a theme switch repaints without re-rendering.
 */
function useSeriesColor(tone = chartRecipe.defaults.tone, seriesCount = 0) {
    const theme = useOptionalHjmTheme()?.environment.theme ?? "light";
    const brand = usesChartBrandSeries(tone, seriesCount) ? cssColor(chartRecipe.brandSeries) : null;
    return useCallback((series, index) => series.color ?? brand ?? resolveDatavizSeriesColor(theme, index), [theme, brand]);
}
function useSvgId() {
    return useId().replace(/[^a-zA-Z0-9_-]/g, "");
}
/**
 * The `.hjm-chart__label` font size (caption × text scale, profile typography included). Geometry reserves value-axis
 * room from it with the same estimate as Native, so the server render and both platforms share one gutter.
 */
function useChartLabelFontSize() {
    const theme = useOptionalHjmTheme();
    const metrics = theme?.designProfile?.tokens.typography[chrome.labelVariant] ?? typography[chrome.labelVariant];
    return metrics.fontSize * (theme?.environment.textScale ?? 1);
}
/** Responsive width: `fallback` renders on the server and before the first measurement. */
function useMeasuredWidth(fallback) {
    const [width, setWidth] = useState(fallback);
    const [node, setNode] = useState(null);
    useLayoutEffect(() => {
        if (!node)
            return;
        const update = (next) => { if (next > 0)
            setWidth(Math.round(next)); };
        update(node.getBoundingClientRect().width);
        if (typeof ResizeObserver === "undefined")
            return;
        const observer = new ResizeObserver((entries) => update(entries[0]?.contentRect.width ?? 0));
        observer.observe(node);
        return () => observer.disconnect();
    }, [node]);
    return [setNode, width];
}
/**
 * Controlled/uncontrolled focus plus a transient scrub index (same model as the Native renderer).
 *
 * An uncontrolled selection is a category, not a position: when the data changes it follows its label (and which of
 * equal labels) to the label's new index, so a re-ordered or extended bar morph keeps the reader's bar (Lucian 095).
 * When the label is gone the selection ends for good and `onFocusChange(null)` reports it, as a release does. It used
 * to stay stored while hidden, so a day picked in the 7-day view came back two periods later in 4 weeks after 13 and 26 weeks had no such
 * day (2026-12-19 Utilverse trend screen). A product whose periods reuse a label for something else (the day "12. 13."
 * and the week "12. 13.") knows that, not the chart: it controls `focusIndex`.
 */
function useFocus({ focusIndex, defaultFocusIndex = null, onFocusChange, holdOnRelease = false }, fallback, categories) {
    const categoryKey = (index) => index === null || categories?.[index] === undefined ? null : JSON.stringify([categories[index], categories.slice(0, index).filter(value => value === categories[index]).length]);
    const [own, setOwn] = useState(() => ({ index: defaultFocusIndex, key: categoryKey(defaultFocusIndex) }));
    const [scrub, setScrub] = useState(null);
    const last = useRef(null);
    /** The settled index the current scrub started from, so a scrub the page scroll takes over leaves no trace. */
    const origin = useRef(null);
    const released = useRef(false);
    const mapped = categories && own.key !== null ? categories.findIndex((_, index) => categoryKey(index) === own.key) : own.index;
    if (mapped === -1) {
        // React's update-during-render pattern: the selection whose label is gone is dropped before anything is drawn.
        if (focusIndex === undefined)
            released.current = true;
        setOwn({ index: null, key: null });
    }
    const ownSelection = mapped === -1 ? null : mapped;
    const settled = focusIndex !== undefined ? (categories && (focusIndex === null || categories[focusIndex] === undefined) ? null : focusIndex) : ownSelection;
    const focus = scrub ?? settled ?? fallback;
    useEffect(() => {
        if (!released.current)
            return;
        released.current = false;
        onFocusChange?.(null, { scrubbing: false });
    }, [categories]);
    const set = useCallback((index, scrubbing) => {
        if (scrubbing) {
            origin.current ??= { index: settled };
            setScrub(index);
            last.current = index;
        }
        else {
            origin.current = null;
            setScrub(null);
            if (focusIndex === undefined)
                setOwn({ index, key: categoryKey(index) });
        }
        onFocusChange?.(index, { scrubbing });
    }, [focusIndex, onFocusChange, categories, settled]);
    const release = useCallback(() => set(holdOnRelease ? last.current : null, false), [set, holdOnRelease]);
    const cancel = useCallback(() => { if (origin.current)
        set(origin.current.index, false); }, [set]);
    return { focus, scrubbing: scrub !== null, set, release, cancel };
}
/** Press-and-drag; the pointer is captured so a drag that leaves the plot keeps scrubbing. */
function useScrub(pick, onScrub, onEnd, onCancel) {
    const active = useRef(null);
    const at = (event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        return pick(event.clientX - rect.left, event.clientY - rect.top);
    };
    return {
        onPointerDown(event) {
            if (event.button !== 0)
                return;
            active.current = event.pointerId;
            event.currentTarget.setPointerCapture?.(event.pointerId);
            onScrub(at(event));
        },
        onPointerMove(event) {
            if (active.current !== event.pointerId)
                return;
            onScrub(at(event));
        },
        onPointerUp(event) {
            if (active.current !== event.pointerId)
                return;
            active.current = null;
            onEnd();
        },
        // The browser cancels the pointer when a touch turns into a page scroll: that is not a selection (2026-12-22).
        onPointerCancel(event) {
            if (active.current !== event.pointerId)
                return;
            active.current = null;
            onCancel();
        },
    };
}
function valueText(categories, series, index, format, missing) {
    const values = series.map((item) => { const v = item.values[index]; return isChartNumber(v) ? format(v) : missing; });
    return series.length === 1 ? `${categories[index]} ${values[0]}` : `${categories[index]} ${series.map((item, s) => `${item.label} ${values[s]}`).join(", ")}`;
}
/** Arrow/Home/End stepping over observed indices only; returns undefined for unrelated keys. */
function keyStep(event, available, focus, nextKeys, previousKeys) {
    if (isBrowserChord(event))
        return undefined;
    if (nextKeys.includes(event.key))
        return stepChartIndex(available, focus, 1);
    if (previousKeys.includes(event.key))
        return stepChartIndex(available, focus, -1);
    if (event.key === "Home")
        return available[0] ?? null;
    if (event.key === "End")
        return available.at(-1) ?? null;
    return undefined;
}
function CursorBubble({ x, width, text }) {
    // Clamped like the Native bubble so the label never leaves the plot.
    const half = 44, center = Math.min(width - half, Math.max(half, x));
    return _jsx("span", { className: "hjm-chart__bubble", "aria-hidden": "true", style: { left: center }, children: isolateValue(text) });
}
// Paths/rectangles update their host attributes directly; values, axes and accessibility
// always come from the latest real data. No per-frame React reconciliation.
function MotionLinePath({ points, lower, floor, curve, animate, ...rest }) {
    const reducedMotion = useOptionalHjmTheme()?.environment.reducedMotion;
    const node = useRef(null);
    const previous = useRef(null);
    const path = (p, base, edge) => base === undefined ? linePath(p, curve) : areaPath(p, base, curve, edge);
    const signature = JSON.stringify([points, lower, floor, curve]);
    useLayoutEffect(() => {
        const before = previous.current;
        const target = { points, lower, floor };
        previous.current = target;
        // A bounded morph avoids multiplying frame work for dense historical datasets.
        const morph = animate && !reducedMotion && !document.hidden && before && points.length + before.points.length <= 1024 ? prepareChartLineMorph(before.points, points) : null;
        if (!morph) {
            node.current?.setAttribute("d", path(points, floor, lower));
            return;
        }
        const lowerMorph = before?.lower && lower ? prepareChartLineMorph(before.lower, lower) : null;
        let frame = 0, start;
        const paint = (t) => {
            const current = t === 1 ? target : { points: morph(t), lower: lowerMorph?.(t) ?? lower, floor: floor === undefined ? undefined : (before?.floor ?? floor) + (floor - (before?.floor ?? floor)) * t };
            previous.current = current;
            const d = path(current.points, current.floor, current.lower);
            node.current?.setAttribute("d", d);
        };
        const tick = (now) => { start ??= now; const t = Math.min(1, (now - start) / 220); paint(1 - (1 - t) ** 3); if (t < 1)
            frame = requestAnimationFrame(tick); };
        paint(0);
        frame = requestAnimationFrame(tick);
        const visibility = () => { if (document.hidden) {
            cancelAnimationFrame(frame);
            paint(1);
        } };
        document.addEventListener("visibilitychange", visibility);
        return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", visibility); };
    }, [signature, animate, reducedMotion]);
    return _jsx("path", { ...rest, ref: node, d: path(points, floor, lower) });
}
function MotionBar({ bar, animate, vertical, layout, ...rest }) {
    const reducedMotion = useOptionalHjmTheme()?.environment.reducedMotion;
    const node = useRef(null), previous = useRef(null);
    const pathOf = (box) => chartBarPath(box, { radius: chartRecipe.bar.radius, vertical, layout, outerEnd: bar.outerEnd, negative: bar.value < 0 });
    const signature = JSON.stringify([bar, vertical, layout]);
    useLayoutEffect(() => {
        const before = previous.current;
        previous.current = bar;
        if (!animate || reducedMotion || !before || document.hidden) {
            node.current?.setAttribute("d", pathOf(bar));
            return;
        }
        let frame = 0, start;
        const paint = (t) => {
            const value = { ...bar, x: before.x + (bar.x - before.x) * t, y: before.y + (bar.y - before.y) * t, width: before.width + (bar.width - before.width) * t, height: before.height + (bar.height - before.height) * t };
            previous.current = value;
            node.current?.setAttribute("d", pathOf(value));
        };
        const tick = (now) => { start ??= now; const t = Math.min(1, (now - start) / 220); paint(1 - (1 - t) ** 3); if (t < 1)
            frame = requestAnimationFrame(tick); };
        paint(0);
        frame = requestAnimationFrame(tick);
        const visibility = () => { if (document.hidden) {
            cancelAnimationFrame(frame);
            paint(1);
        } };
        document.addEventListener("visibilitychange", visibility);
        return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", visibility); };
    }, [signature, animate, reducedMotion]);
    return _jsx("path", { ...rest, ref: node, d: pathOf(bar) });
}
function FixedChartSummary({ data, colorOf, format, missingLabel, compact }) {
    return _jsxs("div", { className: "hjm-chart__summary", "data-compact": compact || undefined, children: [_jsxs("span", { className: "hjm-chart__summary-label", children: [data.label, data.category === null ? "" : ` · ${data.category}`] }), _jsx("span", { className: "hjm-chart__summary-value", children: isolateValue(data.value === null ? missingLabel : format(data.value)) }), data.items.length > 1 && _jsx(ChartLegend, { layout: "stack", items: data.items.map(item => ({ id: item.series.id, label: item.series.label, color: colorOf(item.series, item.index), value: item.value === null ? missingLabel : format(item.value) })) })] });
}
function FixedChartExtremes({ data, labels, format }) {
    return _jsxs("div", { className: "hjm-chart__summary-extremes", children: [data.high && _jsxs("span", { children: [`${data.primary.label} · ${labels.high} ${data.high.category} `, isolateValue(format(data.high.value))] }), data.low && _jsxs("span", { children: [`${data.primary.label} · ${labels.low} ${data.low.category} `, isolateValue(format(data.low.value))] })] });
}
/** Cartesian series legend: names and colors only, since values follow focus in the summary or cursor. */
function SeriesLegend({ series, colorOf }) {
    return _jsx(ChartLegend, { layout: "inline", items: series.map((item, s) => ({ id: item.id, label: item.label, color: colorOf(item, s) })) });
}
export function LineChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height = chartRecipe.heights.regular, width: fallbackWidth = 320, curve = "linear", missingConnection = "none", area, stacked = false, invert = false, domain, includeZero, referenceValue, extremes, summary, showLegend, showAxis = !!summary, valueAxis = false, ticks: tickOverride, cursorLabel, animateChanges = false, scrubEmphasis, tone, className, layoutStyle, ...focusProps }) {
    validateChartSeries(categories, series);
    const colorOf = useSeriesColor(tone, series.length), id = useSvgId(), descriptionId = `${id}-description`;
    const [measure, width] = useMeasuredWidth(fallbackWidth);
    const labelFontSize = useChartLabelFontSize(), labelled = showAxis || valueAxis;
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
    const g = useMemo(() => resolveLineGeometry({
        categories, series, width, height, insets, invert, stacked,
        ...(domain ? { domain } : {}), ...(includeZero === undefined ? {} : { includeZero }),
        ...(labelled ? { valueLabels: { format: formatValue, fontSize: labelFontSize, ticks: tickOverride } } : {}),
    }), [categories, series, width, height, insets, invert, stacked, domain, includeZero, labelled, formatValue, labelFontSize, tickOverride]);
    // Release returns to the default (latest) focus unless holdOnRelease keeps the scrubbed point.
    const handlers = useScrub((x) => nearestChartIndex(g.xs, x, available), (index) => set(index, true), release, cancel);
    const showArea = area ?? series.length === 1;
    const reference = referenceValue === "first" ? series[0]?.values.find(isChartNumber) : referenceValue;
    const summaryData = summary ? resolveChartSummary(categories, series, focus, summary) : null;
    const marks = extremes && !summary && !scrubbing ? seriesExtremes(series[0]?.values ?? []) : null;
    const onKeyDown = (event) => {
        const next = keyStep(event, available, focus, ["ArrowRight", "ArrowUp"], ["ArrowLeft", "ArrowDown"]);
        if (next === undefined)
            return;
        event.preventDefault();
        set(next, false);
    };
    return (_jsxs("div", { ref: measure, className: classNames("hjm-chart", "hjm-chart--line", className), style: { ...chromeStyle, ...layoutStyle }, "data-scrubbing": scrubbing || undefined, children: [summaryData && _jsx(FixedChartSummary, { compact: summary?.compact, data: summaryData, colorOf: colorOf, format: formatValue, missingLabel: missingLabel }), (showLegend ?? (!summary && series.length > 1)) && _jsx(SeriesLegend, { series: series, colorOf: colorOf }), _jsxs("div", { className: "hjm-chart__plot", role: "slider", tabIndex: 0, "aria-label": accessibilityLabel, "aria-describedby": descriptionId, "aria-valuemin": 0, "aria-valuemax": Math.max(0, categories.length - 1), "aria-valuenow": focus ?? 0, "aria-valuetext": focus === null ? missingLabel : valueText(categories, series, focus, formatValue, missingLabel), style: { blockSize: height }, onKeyDown: onKeyDown, ...handlers, children: [_jsxs("svg", { width: width, height: height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true", focusable: "false", children: [_jsxs("defs", { children: [_jsx("clipPath", { id: `${id}-scrub`, children: _jsx("rect", { x: scrubEmphasis === "after" && focus !== null ? g.xs[focus] ?? g.plot.left : g.plot.left, y: 0, width: focus === null ? width : scrubEmphasis === "after" ? g.plot.right - (g.xs[focus] ?? g.plot.left) : (g.xs[focus] ?? g.plot.right) - g.plot.left, height: height }) }), series.map((item, s) => (_jsxs("linearGradient", { id: `${id}-area-${s}`, x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0", stopColor: colorOf(item, s), stopOpacity: chartRecipe.area.topOpacity }), _jsx("stop", { offset: "1", stopColor: colorOf(item, s), stopOpacity: chartRecipe.area.bottomOpacity })] }, item.id)))] }), (tickOverride ?? g.ticks).map((tick) => _jsx("line", { className: "hjm-chart__grid", x1: g.plot.left, x2: g.plot.right, y1: g.y(tick), y2: g.y(tick) }, tick)), labelled ? (tickOverride ?? g.ticks).map((tick) => _jsx("text", { className: "hjm-chart__label", x: g.plot.left - chartRecipe.axis.labelGap, y: g.y(tick), dominantBaseline: "middle", textAnchor: "end", children: formatValue(tick) }, `t${tick}`)) : null, isChartNumber(reference) ? (_jsx("line", { className: "hjm-chart__reference", x1: g.plot.left, x2: g.plot.right, y1: g.y(reference), y2: g.y(reference), strokeDasharray: chartRecipe.reference.dash.join(" ") })) : null, g.paintOrder.map(s => {
                                const item = series[s], color = colorOf(item, s), segments = splitSegments(g.plots[s]);
                                const lower = g.lower?.[s];
                                const context = item.emphasis === "context";
                                const lineWidth = context ? chartRecipe.line.contextStrokeWidth : chartRecipe.line.strokeWidth;
                                const dash = item.stroke === "dashed" ? chartRecipe.line.dash.join(" ") : undefined;
                                return (_jsxs("g", { "data-series": item.id, children: [missingConnection === "dotted" && segments.flatMap(segment => segment.filter((point, index) => (index === 0 && point.index > 0) || (index === segment.length - 1 && point.index < categories.length - 1))).map(point => _jsx("line", { x1: point.x, y1: point.y, x2: point.x, y2: g.plot.bottom, stroke: color, strokeWidth: chartRecipe.line.strokeWidth, strokeDasharray: chartRecipe.line.missingDash.join(" "), strokeLinecap: "round", opacity: chartRecipe.line.missingOpacity }, `gap${point.index}`)), missingConnection === "bridge" && segments.slice(1).map((segment, index) => {
                                            const before = segments[index].at(-1), after = segment[0];
                                            return _jsx("line", { "data-missing-bridge": "true", x1: before.x, y1: before.y, x2: after.x, y2: after.y, stroke: color, strokeWidth: chartRecipe.line.strokeWidth, strokeDasharray: chartRecipe.line.missingDash.join(" "), strokeLinecap: "round", opacity: chartRecipe.line.missingOpacity }, `bridge${index}`);
                                        }), (showArea || stacked) && !context ? segments.map((segment, i) => (_jsx(MotionLinePath, { animate: animateChanges, points: segment, floor: g.plot.bottom, curve: curve, lower: lower ? segment.map((p) => lower[p.index]) : undefined, className: "hjm-chart__area", fill: `url(#${id}-area-${s})` }, `a${i}`))) : null, segments.map((segment, i) => (_jsxs("g", { children: [_jsx(MotionLinePath, { animate: animateChanges, points: segment, curve: curve, className: "hjm-chart__line", stroke: scrubEmphasis && focus !== null ? "var(--hjm-chart-axis-label)" : color, strokeWidth: lineWidth, strokeDasharray: dash, fill: "none", strokeLinejoin: "round", strokeLinecap: "round" }), scrubEmphasis && focus !== null && _jsx("g", { clipPath: `url(#${id}-scrub)`, children: _jsx(MotionLinePath, { animate: animateChanges, points: segment, curve: curve, className: "hjm-chart__line", stroke: color, strokeWidth: lineWidth, strokeDasharray: dash, fill: "none", strokeLinejoin: "round", strokeLinecap: "round" }) })] }, `l${i}`))), segments.filter((segment) => segment.length === 1).map((segment) => (_jsx("circle", { cx: segment[0].x, cy: segment[0].y, r: 3, fill: color }, `d${segment[0].index}`))), g.lowSample[s].map((point) => point && (_jsx("circle", { "data-low-sample": "true", cx: point.x, cy: point.y, r: chartRecipe.line.lowSampleRadius, fill: "var(--hjm-color-bg)", stroke: color, strokeWidth: chartRecipe.line.lowSampleStrokeWidth }, `s${point.index}`)))] }, item.id));
                            }), focus !== null && g.xs[focus] !== undefined ? (_jsxs("g", { className: "hjm-chart__focus", children: [_jsx("line", { className: "hjm-chart__cursor", x1: g.xs[focus], x2: g.xs[focus], y1: g.plot.top - 4, y2: g.plot.bottom, strokeWidth: chartRecipe.cursor.strokeWidth, strokeDasharray: scrubbing ? undefined : chartRecipe.cursor.dash.join(" ") }), g.paintOrder.map(s => {
                                        const item = series[s], low = g.lowSample[s][focus], p = g.plots[s][focus] ?? low;
                                        if (!p)
                                            return null;
                                        const color = colorOf(item, s), context = item.emphasis === "context";
                                        // Context lines mark the focused category without a halo; a low-sample point stays hollow.
                                        return (_jsxs("g", { children: [!context && _jsx("circle", { cx: p.x, cy: p.y, r: chartRecipe.line.focusHaloRadius, fill: color, opacity: chartRecipe.line.focusHaloOpacity }), low
                                                    ? _jsx("circle", { cx: p.x, cy: p.y, r: context ? chartRecipe.line.contextPointRadius : chartRecipe.line.pointRadius, fill: "var(--hjm-color-bg)", stroke: color, strokeWidth: chartRecipe.line.lowSampleStrokeWidth })
                                                    : _jsx("circle", { className: "hjm-chart__dot", cx: p.x, cy: p.y, r: context ? chartRecipe.line.contextPointRadius : chartRecipe.line.pointRadius, fill: color, strokeWidth: 2 })] }, item.id));
                                    })] })) : null, marks && extremes ? [[marks.max, extremes.high], [marks.min, extremes.low]]
                                .filter(([index], i) => i === 0 || index !== marks.max)
                                .map(([index, label]) => {
                                const p = g.plots[0][index];
                                if (!p)
                                    return null;
                                // Place extrema on opposite sides even in a compressed, inverted rank domain.
                                const dy = index === (invert ? marks.min : marks.max) ? -10 : 16;
                                return (_jsx("text", { className: "hjm-chart__label hjm-chart__extreme", x: Math.min(g.plot.right - 4, Math.max(g.plot.left + 4, p.x)), y: Math.max(10, Math.min(height - 2, p.y + dy)), textAnchor: p.x < width * 0.2 ? "start" : p.x > width * 0.8 ? "end" : "middle", children: `${label} ${formatValue(p.value)}` }, label));
                            }) : null, showAxis && resolveChartCategoryLabels(categories, g.xs, [0, width], labelFontSize).map(({ index, x }) => _jsx("text", { className: "hjm-chart__label", x: x, y: height - 4, textAnchor: "middle", children: categories[index] }, index))] }), !summary && (scrubbing || focusProps.showFocusLabel) && focus !== null && g.xs[focus] !== undefined ? _jsx(CursorBubble, { x: g.xs[focus], width: width, text: cursorLabel?.(focus) ?? categories[focus] }) : null] }), summaryData && extremes && _jsx(FixedChartExtremes, { data: summaryData, labels: extremes, format: formatValue }), _jsx("p", { id: descriptionId, className: "hjm-visually-hidden", children: describeChart(categories, series, formatValue, missingLabel) })] }));
}
export function BarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, height, width: fallbackWidth = 320, orientation = "vertical", layout = "grouped", domain, summary, showLegend, showAxis = !!summary, showValues = false, cursorLabel, animateChanges = false, tone, className, layoutStyle, ...focusProps }) {
    validateChartSeries(categories, series);
    const colorOf = useSeriesColor(tone, series.length), id = useSvgId(), descriptionId = `${id}-description`;
    const [measure, width] = useMeasuredWidth(fallbackWidth);
    const labelFontSize = useChartLabelFontSize();
    const vertical = orientation === "vertical", valueAxis = showAxis && vertical;
    // Horizontal bars grow with the category count so labels never overlap (same rule as Native).
    const resolvedHeight = height ?? (vertical ? chartRecipe.heights.regular : Math.max(chartRecipe.heights.compact, categories.length * 36 + spacing.lg));
    const available = useMemo(() => observedIndices(series), [series]);
    const { focus, scrubbing, set, cancel } = useFocus(focusProps, summary ? available.at(-1) ?? null : null, categories);
    const summaryData = summary ? resolveChartSummary(categories, series, focus, summary) : null;
    // The persistent bubble over a pressed vertical bar takes the top row, reserved as LineChart's is (same rule as Native).
    const bubbleRow = vertical && !summary && focusProps.showFocusLabel ? spacing.xxxl : 0;
    const insets = useMemo(() => vertical
        ? (showAxis ? { ...chartRecipe.insets.axis, top: chartRecipe.insets.axis.top + bubbleRow } : { ...chartRecipe.insets.plot, top: chartRecipe.insets.plot.top + bubbleRow, bottom: spacing.lg })
        // Horizontal: the geometry sizes the category name gutter (categoryLabels), as Native. A fixed 72px left empty room
        // beside short names, and longer ones ran out of the chart's start edge.
        : { top: spacing.xs, right: spacing.sm, bottom: spacing.xs, left: spacing.xs }, [vertical, showAxis, bubbleRow]);
    // Horizontal value labels past the bar ends: the geometry sizes the right gutter to the widest one (barEndGutter).
    const endLabels = showValues && !vertical;
    const g = useMemo(() => resolveBarGeometry({ categories, series, width, height: resolvedHeight, insets, orientation, layout, ...(domain ? { domain } : {}),
        ...(valueAxis ? { valueLabels: { format: formatValue, fontSize: labelFontSize } } : {}),
        ...(showValues ? { barValueLabels: { format: formatValue, fontSize: labelFontSize } } : {}),
        // Vertical: room for the end labels to sit centred on their bars; horizontal: the start gutter for the names.
        categoryLabels: { fontSize: labelFontSize } }), [categories, series, width, resolvedHeight, insets, orientation, layout, domain, valueAxis, showValues, formatValue, labelFontSize]);
    const categoryKeys = useMemo(() => {
        const occurrences = new Map();
        return categories.map(label => { const occurrence = occurrences.get(label) ?? 0; occurrences.set(label, occurrence + 1); return JSON.stringify([label, occurrence]); });
    }, [categories]);
    const handlers = useScrub((x, y) => nearestChartIndex(g.centers, vertical ? x : y, available), (index) => set(index, true), () => set(focus, false), cancel);
    const onKeyDown = (event) => {
        if (event.key === "Escape" && focus !== null) {
            event.preventDefault();
            set(null, false);
            return;
        }
        const next = vertical
            ? keyStep(event, available, focus, ["ArrowRight", "ArrowUp"], ["ArrowLeft", "ArrowDown"])
            : keyStep(event, available, focus, ["ArrowDown", "ArrowRight"], ["ArrowUp", "ArrowLeft"]);
        if (next === undefined)
            return;
        event.preventDefault();
        set(next, false);
    };
    const totals = layout === "stacked" && showValues
        ? categories.map((_, i) => series.reduce((sum, item) => sum + (isChartNumber(item.values[i]) ? item.values[i] : 0), 0))
        : null;
    return (_jsxs("div", { ref: measure, className: classNames("hjm-chart", "hjm-chart--bar", className), style: { ...chromeStyle, ...layoutStyle }, "data-orientation": orientation, "data-scrubbing": scrubbing || undefined, children: [summaryData && _jsx(FixedChartSummary, { compact: summary?.compact, data: summaryData, colorOf: colorOf, format: formatValue, missingLabel: missingLabel }), (showLegend ?? (!summary && series.length > 1)) && _jsx(SeriesLegend, { series: series, colorOf: colorOf }), _jsxs("div", { className: "hjm-chart__plot", role: "slider", tabIndex: 0, "aria-label": accessibilityLabel, "aria-describedby": descriptionId, "aria-orientation": vertical ? "horizontal" : "vertical", "aria-valuemin": 0, "aria-valuemax": Math.max(0, categories.length - 1), "aria-valuenow": focus ?? 0, "aria-valuetext": focus === null ? accessibilityLabel : valueText(categories, series, focus, formatValue, missingLabel), style: { blockSize: resolvedHeight }, onKeyDown: onKeyDown, ...handlers, children: [_jsxs("svg", { width: width, height: resolvedHeight, viewBox: `0 0 ${width} ${resolvedHeight}`, "aria-hidden": "true", focusable: "false", children: [endLabels ? null : g.ticks.map((tick) => vertical
                                ? _jsx("line", { className: "hjm-chart__grid", x1: g.plot.left, x2: g.plot.right, y1: g.value(tick), y2: g.value(tick) }, tick)
                                : _jsx("line", { className: "hjm-chart__grid", y1: g.plot.top, y2: g.plot.bottom, x1: g.value(tick), x2: g.value(tick) }, tick)), valueAxis ? g.ticks.map((tick) => _jsx("text", { className: "hjm-chart__label", x: g.plot.left - chartRecipe.axis.labelGap, y: g.value(tick), dominantBaseline: "middle", textAnchor: "end", children: formatValue(tick) }, `t${tick}`)) : null, g.bars.map((bar) => (_jsx(MotionBar, { bar: bar, animate: animateChanges && g.bars.length <= 200, vertical: vertical, layout: layout, className: "hjm-chart__bar", "data-index": bar.index, 
                                // Mixed into the ground, not transparent: the grid lines showed through a resting bar (resolveChartRestFill).
                                fill: focus === null || focus === bar.index ? colorOf(series[bar.seriesIndex], bar.seriesIndex)
                                    : `color-mix(in srgb, ${colorOf(series[bar.seriesIndex], bar.seriesIndex)} ${chartRecipe.bar.restOpacity * 100}%, var(--hjm-color-bg))` }, `${series[bar.seriesIndex].id}-${categoryKeys[bar.index]}`))), showValues && layout === "grouped" && g.valueLabelsFit ? g.bars.map((bar) => (_jsx("text", { className: "hjm-chart__label hjm-chart__value", x: vertical ? bar.x + bar.width / 2 : bar.x + bar.width + chartRecipe.bar.valueGap, y: vertical ? bar.y - chartRecipe.bar.valueGap : bar.y + bar.height / 2, dominantBaseline: vertical ? undefined : "middle", textAnchor: vertical ? "middle" : "start", children: formatValue(bar.value) }, `v${bar.seriesIndex}-${bar.index}`))) : null, totals ? totals.map((total, i) => {
                                if (!available.includes(i))
                                    return null;
                                const end = g.value(Math.max(0, ...stackValues(series).map((row) => row[i]?.[1] ?? 0)));
                                return (_jsx("text", { className: "hjm-chart__label hjm-chart__value", x: vertical ? g.centers[i] : end + chartRecipe.bar.valueGap, y: vertical ? end - 4 : g.centers[i], dominantBaseline: vertical ? undefined : "middle", textAnchor: vertical ? "middle" : "start", children: formatValue(total) }, `total${i}`));
                            }) : null, vertical
                                ? resolveChartCategoryLabels(categories, g.centers, [0, width], labelFontSize).map(({ index: i, x }) => _jsx("text", { className: "hjm-chart__label", "data-focused": focus === i || undefined, x: x, y: resolvedHeight - 4, textAnchor: "middle", children: categories[i] }, `c${i}`))
                                : categories.map((category, i) => _jsx("text", { className: "hjm-chart__label", "data-focused": focus === i || undefined, x: g.plot.left - chartRecipe.bar.categoryGap, y: g.centers[i], dominantBaseline: "middle", textAnchor: "end", children: fitChartLabel(category, labelFontSize, g.categoryLabelWidth) }, `c${i}`))] }), !summary && (scrubbing || focusProps.showFocusLabel) && focus !== null && vertical && g.centers[focus] !== undefined
                        ? _jsx(CursorBubble, { x: g.centers[focus], width: width, text: cursorLabel?.(focus) ?? valueText(categories, series, focus, formatValue, missingLabel) })
                        : null] }), _jsx("p", { id: descriptionId, className: "hjm-visually-hidden", children: describeChart(categories, series, formatValue, missingLabel) })] }));
}
/** Swatch + label (+ value). Color is never the only encoding: every row carries its label. */
export function ChartLegend({ items, selectedId, onSelect, exclusion, layout: layoutProp, className, layoutStyle }) {
    const layout = layoutProp ?? (onSelect ? "stack" : "inline");
    validateChartLegendLayout(layout);
    return (_jsx("ul", { className: classNames("hjm-chart-legend", className), style: { ...chromeStyle, ...layoutStyle }, "data-interactive": onSelect ? "" : undefined, "data-layout": layout, children: items.map((item) => {
            const content = (_jsxs(_Fragment, { children: [_jsx("span", { className: "hjm-chart-legend__swatch", "aria-hidden": "true", style: { background: item.color, ...(item.outlineColor === undefined ? {} : { boxShadow: `inset 0 0 0 1px ${item.outlineColor}` }) } }), _jsx("span", { className: "hjm-chart-legend__label", children: item.label }), item.value !== undefined ? _jsx("span", { className: "hjm-chart-legend__value", children: isolateValue(item.value) }) : null] }));
            const dimmed = selectedId != null && selectedId !== item.id;
            return (_jsxs("li", { className: "hjm-chart-legend__item", "data-dimmed": dimmed || undefined, children: [exclusion ? _jsxs("label", { className: "hjm-chart-legend__include", children: [_jsx("input", { type: "checkbox", className: "hjm-choice__input", checked: !exclusion.excludedIds.includes(item.id), "aria-label": exclusion.label(item, !exclusion.excludedIds.includes(item.id)), onChange: () => exclusion.onToggle(item.id) }), _jsx("span", { className: "hjm-choice__indicator", "data-kind": "checkbox", "data-state": exclusion.excludedIds.includes(item.id) ? "unchecked" : "checked", "aria-hidden": "true", children: _jsx(CheckGlyph, { state: !exclusion.excludedIds.includes(item.id) }) })] }) : null, onSelect ? (_jsx("button", { type: "button", className: "hjm-chart-legend__button", "aria-pressed": selectedId === item.id, onClick: () => onSelect(selectedId === item.id ? null : item.id), children: content })) : content] }, item.id));
        }) }));
}
export function PieChart({ data, accessibilityLabel, formatValue, donut = true, size = 180, centerContent, selectedId, defaultSelectedId = null, onSelect, showLegend = true, exclusion, className, layoutStyle, }) {
    const labelTheme = useOptionalHjmTheme();
    const labelMetrics = labelTheme?.designProfile?.tokens.typography[chrome.labelVariant] ?? typography[chrome.labelVariant];
    const labelScale = labelTheme?.environment.textScale ?? 1;
    const colorOf = useSeriesColor(), id = useSvgId(), descriptionId = `${id}-description`;
    const [own, setOwn] = useState(defaultSelectedId);
    const candidate = selectedId !== undefined ? selectedId : own;
    const selected = candidate !== null && exclusion?.excludedIds.includes(candidate) ? null : candidate;
    const interactive = onSelect !== undefined || selectedId !== undefined;
    const select = (next) => { if (selectedId === undefined)
        setOwn(next); onSelect?.(next); };
    const toggle = (next) => select(selected === next ? null : next);
    // The selected slice moves outward by this much, so it is reserved inside the box.
    const lift = 4;
    const radius = size / 2 - lift - 2, inner = donut ? radius * chartRecipe.pie.donutRatio : 0;
    const visibility = resolvePieVisibility(data, exclusion?.excludedIds);
    const slices = resolvePieGeometry(visibility.values, { cx: size / 2, cy: size / 2, radius, innerRadius: inner });
    const center = typeof centerContent === "function" ? centerContent(visibility) : centerContent;
    const legendExclusion = exclusion ? { excludedIds: exclusion.excludedIds, label: (item, included) => exclusion.label(data.find(datum => datum.id === item.id), included),
        onToggle: (id) => exclusion.onExcludedIdsChange(exclusion.excludedIds.includes(id) ? exclusion.excludedIds.filter(key => key !== id) : [...exclusion.excludedIds, id]) } : undefined;
    const colorAt = (index) => colorOf(data[index], index);
    const percentOf = (index) => slices.find((slice) => slice.index === index)?.percent;
    const percentText = (index) => { const p = percentOf(index); return p === undefined ? "" : `${Math.round(p)}%`; };
    const rowValue = (d, i) => isChartNumber(d.value) ? `${formatValue(d.value)}${percentOf(i) !== undefined ? ` · ${percentText(i)}` : ""}` : "—";
    const summary = data.map((d, i) => exclusion?.excludedIds.includes(d.id) ? "" : `${d.label} ${isChartNumber(d.value) ? formatValue(d.value) : ""}${percentOf(i) !== undefined ? ` (${percentText(i)})` : ""}`.trim()).filter(Boolean).join(", ");
    // With a legend, its rows are the keyboard path; slices stay pointer targets so each item has
    // one tab stop. Without a legend the slices themselves become the buttons.
    const sliceButtons = interactive && !showLegend;
    return (_jsxs("div", { className: classNames("hjm-chart", "hjm-chart--pie", className), style: { ...chromeStyle, ...layoutStyle }, children: [_jsxs("div", { className: "hjm-chart__pie", role: sliceButtons ? "group" : "img", "aria-label": accessibilityLabel, "aria-describedby": descriptionId, style: { inlineSize: size, blockSize: size }, children: [_jsxs("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, "aria-hidden": sliceButtons ? undefined : true, focusable: "false", children: [slices.map((slice) => {
                                const datum = data[slice.index], isSelected = selected === datum.id;
                                const mid = (slice.startAngle + slice.endAngle) / 2;
                                return (_jsx("path", { className: "hjm-chart__slice", "data-id": datum.id, "data-selected": isSelected || undefined, d: slice.path, fill: colorAt(slice.index), opacity: selected !== null && !isSelected ? chartRecipe.bar.restOpacity : 1, transform: isSelected ? `translate(${(Math.sin(mid) * lift).toFixed(2)} ${(-Math.cos(mid) * lift).toFixed(2)})` : undefined, ...(interactive ? { onClick: () => toggle(datum.id) } : {}), ...(sliceButtons ? {
                                        role: "button",
                                        tabIndex: 0,
                                        "aria-pressed": isSelected,
                                        "aria-label": `${datum.label} ${rowValue(datum, slice.index)}`,
                                        onKeyDown: (event) => {
                                            if (event.key !== "Enter" && event.key !== " ")
                                                return;
                                            event.preventDefault();
                                            toggle(datum.id);
                                        },
                                    } : {}) }, datum.id));
                            }), !donut ? slices.filter((slice) => slice.percent >= chartRecipe.pie.minLabelPercent * 2).map((slice) => {
                                const label = percentText(slice.index);
                                const labelWidth = label.length * labelMetrics.fontSize * labelScale + spacing.xxs * 2;
                                const labelHeight = labelMetrics.lineHeight * labelScale + spacing.xxs;
                                return _jsxs("g", { pointerEvents: "none", children: [_jsx("rect", { x: slice.centroid.x - labelWidth / 2, y: slice.centroid.y - labelHeight / 2, width: labelWidth, height: labelHeight, style: { rx: "var(--hjm-radius-sm)", fill: "var(--hjm-chart-label-surface)" } }), _jsx("text", { className: "hjm-chart__slice-label", x: slice.centroid.x, y: slice.centroid.y, dominantBaseline: "middle", textAnchor: "middle", children: label })] }, `t${slice.index}`);
                            }) : null] }), donut && center != null ? _jsx("div", { className: "hjm-chart__pie-center", children: center }) : null] }), showLegend ? (_jsx(ChartLegend, { items: data.map((d, i) => ({ id: d.id, label: d.label, color: colorAt(i), value: rowValue(d, i) })), selectedId: selected, ...(legendExclusion ? { exclusion: legendExclusion } : {}), ...(interactive ? { onSelect: select } : {}) })) : null, _jsx("p", { id: descriptionId, className: "hjm-visually-hidden", children: summary })] }));
}
export function RadarChart({ categories, series, accessibilityLabel, formatValue, missingLabel, domain, levels = chartRecipe.radar.levels, size = 240, showLegend, className, layoutStyle, }) {
    validateChartSeries(categories, series);
    const colorOf = useSeriesColor(), id = useSvgId(), descriptionId = `${id}-description`;
    // `size` is the height, the polygon and the width the chart asks of its parent; the names may use all the width it is
    // given (same rule as Native). The spacer asks for `size`, so drawing wider never changes the layout around it.
    const [measure, width] = useMeasuredWidth(size);
    const pad = 44, center = width / 2, middle = size / 2, labelFontSize = useChartLabelFontSize();
    const single = series.length === 1 ? series[0] : undefined;
    const g = resolveRadarGeometry({ categories, series, cx: center, cy: middle, radius: middle - pad, levels, ...(domain ? { domain } : {}),
        axisLabels: { width, fontSize: labelFontSize, ...(single ? { values: single.values.map((value) => isChartNumber(value) ? formatValue(value) : missingLabel) } : {}) } });
    return (_jsxs("div", { className: classNames("hjm-chart", "hjm-chart--radar", className), style: { ...chromeStyle, ...layoutStyle }, children: [_jsxs("div", { ref: measure, className: "hjm-chart__radar", role: "img", "aria-label": accessibilityLabel, "aria-describedby": descriptionId, children: [_jsx("div", { className: "hjm-chart__radar-space", style: { inlineSize: size, blockSize: size } }), _jsxs("svg", { width: width, height: size, viewBox: `0 0 ${width} ${size}`, "aria-hidden": "true", focusable: "false", children: [g.rings.map((ring, i) => _jsx("path", { className: "hjm-chart__grid", d: ring, fill: "none" }, i)), g.axes.map((axis) => _jsx("line", { className: "hjm-chart__grid", x1: center, y1: middle, x2: axis.end.x, y2: axis.end.y }, axis.index)), g.polygons.map((polygon) => {
                                const color = colorOf(series[polygon.seriesIndex], polygon.seriesIndex);
                                return (_jsxs("g", { "data-series": series[polygon.seriesIndex].id, children: [_jsx("path", { className: "hjm-chart__polygon", d: polygon.path, fill: color, fillOpacity: chartRecipe.radar.fillOpacity, stroke: color, strokeWidth: chartRecipe.radar.strokeWidth, strokeLinejoin: "round" }), polygon.points.map((p) => p.value !== null ? _jsx("circle", { cx: p.x, cy: p.y, r: 3, fill: color }, p.index) : null)] }, polygon.seriesIndex));
                            }), g.axes.map((axis) => {
                                const first = series[0]?.values[axis.index];
                                return (_jsxs("g", { children: [_jsx("text", { className: "hjm-chart__label hjm-chart__axis-name", x: axis.labelAt.x, y: axis.labelAt.y, dominantBaseline: "middle", textAnchor: axis.anchor, children: axis.drawnLabel }), series.length === 1 ? (_jsx("text", { className: "hjm-chart__label", x: axis.labelAt.x, y: axis.labelAt.y + chartRecipe.radar.valueLine, dominantBaseline: "middle", textAnchor: axis.anchor, children: isChartNumber(first) ? formatValue(first) : missingLabel })) : null] }, `l${axis.index}`));
                            })] })] }), showLegend ?? series.length > 1 ? _jsx(ChartLegend, { items: series.map((item, s) => ({ id: item.id, label: item.label, color: colorOf(item, s) })) }) : null, _jsx("p", { id: descriptionId, className: "hjm-visually-hidden", children: describeChart(categories, series, formatValue, missingLabel) })] }));
}
export function ScatterChart({ points, accessibilityLabel, xLabel, yLabel, formatX, formatY, height = chartRecipe.heights.tall, width: fallbackWidth = 320, seriesLabels, focusId, onFocusChange, className, layoutStyle, }) {
    const colorOf = useSeriesColor(), id = useSvgId(), descriptionId = `${id}-description`;
    const [measure, width] = useMeasuredWidth(fallbackWidth);
    const [own, setOwn] = useState(null);
    const focused = focusId !== undefined ? focusId : own;
    const choose = (next) => { if (focusId === undefined)
        setOwn(next); onFocusChange?.(next); };
    const labelFontSize = useChartLabelFontSize();
    const g = useMemo(() => resolveScatterGeometry({ points, width, height, yLabels: { format: formatY, fontSize: labelFontSize } }), [points, width, height, formatY, labelFontSize]);
    // Keyboard order follows the x axis so arrows read left to right.
    const ordered = useMemo(() => [...points].sort((a, b) => a.x - b.x || a.y - b.y), [points]);
    const origin = useRef(null);
    const handlers = useScrub((x, y) => nearestScatterPoint(g.points, x, y), (index) => { if (index !== null) {
        origin.current ??= { id: focused };
        choose(points[index].id);
    } }, () => { origin.current = null; }, () => { if (origin.current)
        choose(origin.current.id); origin.current = null; });
    const focusPoint = g.points.find((p) => p.id === focused);
    const sx = scaleLinear(g.xDomain, [g.plot.left, g.plot.right]), sy = scaleLinear(g.yDomain, [g.plot.bottom, g.plot.top]);
    const describe = (p) => `${p.label}, ${xLabel} ${formatX(p.x)}, ${yLabel} ${formatY(p.y)}`;
    const position = ordered.findIndex((p) => p.id === focused);
    const onKeyDown = (event) => {
        let next;
        if (isBrowserChord(event))
            return;
        if (event.key === "ArrowRight" || event.key === "ArrowUp")
            next = ordered[Math.min(ordered.length - 1, position + 1)];
        else if (event.key === "ArrowLeft" || event.key === "ArrowDown")
            next = ordered[position < 0 ? ordered.length - 1 : Math.max(0, position - 1)];
        else if (event.key === "Home")
            next = ordered[0];
        else if (event.key === "End")
            next = ordered.at(-1);
        else if (event.key === "Escape" && focused !== null) {
            event.preventDefault();
            choose(null);
            return;
        }
        else
            return;
        event.preventDefault();
        if (next)
            choose(next.id);
    };
    return (_jsxs("div", { ref: measure, className: classNames("hjm-chart", "hjm-chart--scatter", className), style: { ...chromeStyle, ...layoutStyle }, children: [_jsxs("div", { className: "hjm-chart__plot", role: "slider", tabIndex: 0, "aria-label": accessibilityLabel, "aria-describedby": descriptionId, "aria-valuemin": 0, "aria-valuemax": Math.max(0, points.length - 1), "aria-valuenow": Math.max(0, position), "aria-valuetext": focusPoint ? describe(focusPoint) : accessibilityLabel, style: { blockSize: height }, onKeyDown: onKeyDown, ...handlers, children: [_jsxs("svg", { width: width, height: height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true", focusable: "false", children: [g.yTicks.map((tick) => (_jsxs("g", { children: [_jsx("line", { className: "hjm-chart__grid", x1: g.plot.left, x2: g.plot.right, y1: sy(tick), y2: sy(tick) }), _jsx("text", { className: "hjm-chart__label", x: g.plot.left - chartRecipe.axis.labelGap, y: sy(tick), dominantBaseline: "middle", textAnchor: "end", children: formatY(tick) })] }, `y${tick}`))), g.xTicks.map((tick) => _jsx("text", { className: "hjm-chart__label", x: sx(tick), y: height - 4, textAnchor: "middle", children: formatX(tick) }, `x${tick}`)), g.points.map((p) => {
                                const isFocused = p.id === focused;
                                return (_jsx("circle", { className: classNames("hjm-chart__point", isFocused && "hjm-chart__dot"), "data-id": p.id, cx: p.px, cy: p.py, r: isFocused ? chartRecipe.scatter.focusRadius : chartRecipe.scatter.radius, fill: colorOf({}, p.seriesIndex ?? 0), opacity: focused !== null && !isFocused ? 0.45 : 0.9, strokeWidth: isFocused ? 2 : 0 }, p.id));
                            })] }), focusPoint ? _jsx(CursorBubble, { x: focusPoint.px, width: width, text: `${focusPoint.label} · ${formatX(focusPoint.x)} / ${formatY(focusPoint.y)}` }) : null] }), _jsxs("div", { className: "hjm-chart__axis-titles", "aria-hidden": "true", children: [_jsxs("span", { children: [_jsx("span", { dir: "auto", children: yLabel }), _jsx(LucideGlyph, { node: ArrowUp, size: glyph.xs })] }), _jsxs("span", { children: [_jsx("span", { dir: "auto", children: xLabel }), _jsx(LucideGlyph, { node: ArrowRight, size: glyph.xs })] })] }), seriesLabels && seriesLabels.length > 1 ? _jsx(ChartLegend, { items: seriesLabels.map((label, i) => ({ id: String(i), label, color: colorOf({}, i) })) }) : null, _jsx("p", { id: descriptionId, className: "hjm-visually-hidden", children: points.map(describe).join(". ") })] }));
}
export function Sparkline({ values, color, invert = false, domain, width = chartRecipe.sparkline.width, height = chartRecipe.sparkline.height, accessibilityLabel, missingConnection = "bridge", tone, className, layoutStyle, }) {
    const colorOf = useSeriesColor(tone, 1), id = useSvgId();
    const stroke = color ?? colorOf({}, 0);
    const pad = chartRecipe.sparkline.padding;
    const g = resolveLineGeometry({
        categories: values.map((_, i) => String(i)), series: [{ id: "s", label: "s", values }], width, height,
        insets: { top: pad, right: pad, bottom: pad, left: pad }, invert, ...(domain ? { domain } : {}),
    });
    const segments = splitSegments(g.plots[0]);
    const labelled = accessibilityLabel !== undefined && accessibilityLabel.trim().length > 0;
    return (_jsxs("svg", { className: classNames("hjm-sparkline", className), style: layoutStyle, width: width, height: height, viewBox: `0 0 ${width} ${height}`, focusable: "false", ...(labelled ? { role: "img", "aria-label": accessibilityLabel } : { "aria-hidden": true }), children: [_jsx("defs", { children: _jsxs("linearGradient", { id: `${id}-spark`, x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "0", stopColor: stroke, stopOpacity: 0.28 }), _jsx("stop", { offset: "1", stopColor: stroke, stopOpacity: 0 })] }) }), segments.map((segment, i) => _jsx("path", { d: areaPath(segment, height), fill: `url(#${id}-spark)` }, `a${i}`)), missingConnection === "bridge" && segments.slice(1).map((segment, i) => {
                const before = segments[i].at(-1), after = segment[0];
                return _jsx("line", { "data-missing-bridge": "true", x1: before.x, y1: before.y, x2: after.x, y2: after.y, stroke: stroke, strokeWidth: chartRecipe.sparkline.strokeWidth, strokeDasharray: chartRecipe.line.missingDash.join(" "), strokeLinecap: "round", opacity: chartRecipe.line.missingOpacity }, `b${i}`);
            }), segments.map((segment, i) => _jsx("path", { className: "hjm-chart__line", d: linePath(segment), stroke: stroke, strokeWidth: chartRecipe.sparkline.strokeWidth, fill: "none", strokeLinejoin: "round", strokeLinecap: "round" }, `l${i}`)), segments.filter(segment => segment.length === 1).map(segment => _jsx("circle", { cx: segment[0].x, cy: segment[0].y, r: chartRecipe.sparkline.strokeWidth, fill: stroke }, `d${segment[0].index}`))] }));
}
//# sourceMappingURL=chart.js.map