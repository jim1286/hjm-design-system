import { datavizChromeTokens } from "./dataviz.js";
import { radius, spacing, stroke, typography } from "./foundations.js";
/** Preserve missing values and numeric extrema; paint order must not choose the product's primary series. */
export function resolveChartSummary(categories, series, focus, options) {
    const primary = options.seriesId === undefined ? series[0] : series.find(item => item.id === options.seriesId);
    if (!primary)
        throw new TypeError(`Unknown chart summary series: ${options.seriesId ?? "(empty)"}`);
    const index = focus !== null && Number.isInteger(focus) && focus >= 0 && focus < categories.length ? focus : null;
    const value = index === null ? null : primary.values[index];
    const marks = seriesExtremes(primary.values);
    const extreme = (at) => ({ category: categories[at], value: primary.values[at] });
    return {
        primary,
        label: options.label ?? primary.label,
        category: index === null ? null : categories[index],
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
 */
export function resolveChartCategoryTicks(categories, width) {
    if (!categories.length || width <= 0)
        return [];
    if (categories.length === 1)
        return [0];
    const estimatedWidth = (label) => estimateChartLabelWidth(label, typography[chartRecipe.chrome.labelVariant].fontSize);
    const gap = spacing.sm;
    if (estimatedWidth(categories[0]) + estimatedWidth(categories.at(-1)) + gap > width)
        return [0];
    const step = Math.max(...categories.map(label => estimatedWidth(label) + gap));
    const count = Math.min(categories.length, Math.max(2, Math.floor(width / step) + 1));
    return Array.from({ length: count }, (_, index) => Math.round(index * (categories.length - 1) / (count - 1)));
}
/**
 * Width an SVG chart label will take, from its characters and the label font size actually drawn. SVG text cannot be
 * measured before layout on Native, so both renderers reserve room from this one estimate: `chartRecipe.axis`'s
 * per-character advance in em, with CJK and other wide scripts counted as full-width.
 */
export function estimateChartLabelWidth(label, fontSize) {
    const { narrow, wide } = chartRecipe.axis.labelAdvance;
    return Array.from(label).reduce((sum, char) => sum + (char.codePointAt(0) > 255 ? wide : narrow) * fontSize, 0);
}
/**
 * Left gutter for value labels that end `axis.labelGap` before the plot. A fixed 36px gutter cut a formatted label
 * such as "4,000원" to "000원" on iPhone (2026-12-08), so the gutter follows the widest label actually drawn.
 */
function valueAxisGutter(ticks, labels) {
    const widest = Math.max(0, ...(labels.ticks ?? ticks).map(tick => estimateChartLabelWidth(labels.format(tick), labels.fontSize)));
    return Math.ceil(widest) + chartRecipe.axis.labelGap;
}
export const chartRecipe = {
    summary: { gap: spacing.sm, labelVariant: "caption", valueVariant: "title", compactValueVariant: "bodyLarge" },
    heights: { sparkline: 28, compact: 128, regular: 180, tall: 240 },
    insets: {
        plot: { top: spacing.lg, right: spacing.xs, bottom: spacing.xs, left: spacing.xs },
        // `left` is the margin outside the value labels; the geometry adds the label gutter from `ChartValueLabels`.
        axis: { top: spacing.md, right: spacing.xs, bottom: spacing.lg, left: spacing.xs },
    },
    /**
     * Value-axis labels end `labelGap` before the plot edge. `labelAdvance` is the em width per character used to size
     * label room: the 7px Latin / 12px wide advances category ticks have used at the 11px caption since 2026-11-06,
     * kept as em so profile typography and text scale carry into the estimate.
     */
    axis: { labelGap: 6, labelAdvance: { narrow: 7 / 11, wide: 12 / 11 } },
    line: { strokeWidth: 2.4, contextStrokeWidth: 1.5, contextPointRadius: 3.5, dash: [5, 4], lowSampleRadius: 3.5, lowSampleStrokeWidth: 1.5, pointRadius: 4.5, focusHaloRadius: 9, focusHaloOpacity: 0.25, missingDash: [1, 5], missingOpacity: 0.55 },
    area: { topOpacity: 0.32, bottomOpacity: 0 },
    bar: { radius: radius.sm / 2, maxWidth: 28, bandPadding: 0.36, groupGap: 2, restOpacity: 0.4 },
    pie: { donutRatio: 0.62, padAngle: 0.012, minLabelPercent: 4 },
    radar: { levels: 4, strokeWidth: 2, fillOpacity: 0.22, labelOffset: spacing.sm },
    scatter: { radius: 5, focusRadius: 8 },
    sparkline: { width: 72, height: 28, strokeWidth: 1.8, padding: 2 },
    cursor: { strokeWidth: stroke.subtle, dash: [2, 3] },
    reference: { dash: [2, 4] },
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
};
export function validateChartLegendLayout(value) {
    if (value !== "stack" && value !== "inline")
        throw new TypeError(`Unsupported ChartLegend layout: ${String(value)}`);
}
// ---------------------------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------------------------
export function validateChartSeries(categories, series) {
    if (series.length === 0)
        throw new TypeError("Chart needs at least one series");
    const ids = new Set();
    for (const item of series) {
        if (!item.id.trim())
            throw new TypeError("Chart series id must not be empty");
        if (ids.has(item.id))
            throw new TypeError(`Duplicate chart series id: ${item.id}`);
        ids.add(item.id);
        if (!item.label.trim())
            throw new TypeError(`Chart series "${item.id}" label must not be empty`);
        if (item.values.length !== categories.length) {
            throw new RangeError(`Chart series "${item.id}" has ${item.values.length} values for ${categories.length} categories`);
        }
        if (item.lowSample && item.lowSample.length !== item.values.length) {
            throw new RangeError(`Chart series "${item.id}" has ${item.lowSample.length} lowSample flags for ${item.values.length} values`);
        }
    }
}
export const isChartNumber = (value) => typeof value === "number" && Number.isFinite(value);
// ---------------------------------------------------------------------------------------------
// Scales and ticks
// ---------------------------------------------------------------------------------------------
/**
 * "Nice" step (1, 2, 2.5, 5 × 10^n) so axis labels read like 0/25/50 rather than 0/23.7/47.4. With `whole`, only
 * whole-number steps qualify: counts and won amounts cannot sit on 0.5 or 2.5 (2026-12-08, an all-zero spend chart
 * labelled 0.5원 steps).
 */
export function niceStep(span, count, whole = false) {
    if (!(span > 0) || count < 1)
        return 1;
    const raw = span / count, power = 10 ** Math.floor(Math.log10(raw)), ratio = raw / power;
    const nice = [1, 2, 2.5, 5, 10].find(n => ratio <= n && (!whole || Number.isInteger(n * power)));
    // Below 1 no whole step is nicer than 1 itself.
    return nice === undefined ? 1 : nice * power;
}
/** Ticks on nice steps inside [min, max]; `whole` keeps them on whole numbers for whole-number data. */
export function niceTicks(min, max, count = 4, whole = false) {
    if (!Number.isFinite(min) || !Number.isFinite(max))
        return [];
    if (min === max)
        return [min];
    const step = niceStep(max - min, count, whole), start = Math.ceil(min / step - 1e-9) * step;
    const ticks = [];
    for (let tick = start; tick <= max + step * 1e-9; tick += step)
        ticks.push(Number(tick.toPrecision(12)));
    return ticks;
}
/**
 * Value domain. Lines zoom to the observed range (stock charts) unless `includeZero`; bars always
 * include zero so heights compare honestly. `padding` widens a flat series so it is not drawn on an edge.
 */
export function resolveChartDomain(values, { domain, includeZero = false, nice = false, padding = 0 } = {}) {
    if (domain)
        return domain;
    const observed = values.filter(isChartNumber);
    if (!observed.length)
        return [0, 1];
    let min = Math.min(...observed), max = Math.max(...observed);
    const nonNegative = min >= 0, whole = hasWholeValues(observed);
    if (includeZero) {
        min = Math.min(0, min);
        max = Math.max(0, max);
    }
    if (min === max) {
        // A flat series is widened off the edge, but never below zero for non-negative data and by whole units for
        // whole-number data: an all-zero spend chart drew −1원…1원 (2026-12-08). All zeros now give [0, 1].
        const spread = Math.abs(min) * 0.1 || 1, pad = whole ? Math.ceil(spread) : spread;
        min = nonNegative ? Math.max(0, min - pad) : min - pad;
        max += pad;
    }
    if (padding > 0) {
        const pad = (max - min) * padding;
        if (!(includeZero && min === 0))
            min -= pad;
        max += pad;
    }
    if (nice) {
        const step = niceStep(max - min, 4, whole);
        min = Math.floor(min / step) * step;
        max = Math.ceil(max / step) * step;
    }
    return [min, max];
}
/** Whether ticks between these observations must stay whole (counts, won amounts). No observation counts as whole. */
function hasWholeValues(values) {
    return values.filter(isChartNumber).every(Number.isInteger);
}
/** Linear scale from value domain to pixel range; `invert` puts the minimum at the top (ranks, ERA). */
export function scaleLinear(domain, range, invert = false) {
    const [d0, d1] = domain, [r0, r1] = invert ? [range[1], range[0]] : range, span = d1 - d0;
    return value => span === 0 ? (r0 + r1) / 2 : r0 + (value - d0) / span * (r1 - r0);
}
export function scaleBand(count, range, padding = chartRecipe.bar.bandPadding) {
    const length = range[1] - range[0], step = count > 0 ? length / count : 0, bandwidth = step * (1 - padding);
    return { step, bandwidth, start: index => range[0] + index * step + (step - bandwidth) / 2, center: index => range[0] + index * step + step / 2 };
}
/** Evenly spaced x positions for line/area categories (first and last on the plot edges). */
export function pointPositions(count, range) {
    if (count <= 1)
        return [Math.round((range[0] + range[1]) / 2)];
    const step = (range[1] - range[0]) / (count - 1);
    return Array.from({ length: count }, (_, i) => range[0] + i * step);
}
// ---------------------------------------------------------------------------------------------
// Paths
// ---------------------------------------------------------------------------------------------
const fixed = (value) => Number(value.toFixed(2));
/** Monotone-X cubic (Fritsch–Carlson): smooth without overshooting the data, like d3.curveMonotoneX. */
function monotoneTangents(points) {
    const n = points.length, slopes = [], tangents = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++)
        slopes.push((points[i + 1].y - points[i].y) / ((points[i + 1].x - points[i].x) || 1));
    tangents[0] = slopes[0] ?? 0;
    tangents[n - 1] = slopes[n - 2] ?? 0;
    for (let i = 1; i < n - 1; i++)
        tangents[i] = slopes[i - 1] * slopes[i] <= 0 ? 0 : (slopes[i - 1] + slopes[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
        if (slopes[i] === 0) {
            tangents[i] = 0;
            tangents[i + 1] = 0;
            continue;
        }
        const a = tangents[i] / slopes[i], b = tangents[i + 1] / slopes[i], h = a * a + b * b;
        if (h > 9) {
            const t = 3 / Math.sqrt(h);
            tangents[i] = t * a * slopes[i];
            tangents[i + 1] = t * b * slopes[i];
        }
    }
    return tangents;
}
export function linePath(points, curve = "linear") {
    if (!points.length)
        return "";
    const head = `M${fixed(points[0].x)},${fixed(points[0].y)}`;
    if (points.length === 1)
        return head;
    if (curve === "step")
        return head + points.slice(1).map((p, i) => `H${fixed((points[i].x + p.x) / 2)}V${fixed(p.y)}H${fixed(p.x)}`).join("");
    if (curve === "monotone" && points.length > 2) {
        const t = monotoneTangents(points);
        return head + points.slice(1).map((p, i) => {
            const a = points[i], dx = (p.x - a.x) / 3;
            return `C${fixed(a.x + dx)},${fixed(a.y + dx * t[i])} ${fixed(p.x - dx)},${fixed(p.y - dx * t[i + 1])} ${fixed(p.x)},${fixed(p.y)}`;
        }).join("");
    }
    return head + points.slice(1).map(p => `L${fixed(p.x)},${fixed(p.y)}`).join("");
}
/** Closed area under a line down to `floor` (or between two edges for stacked areas via `lower`). */
export function areaPath(points, floor, curve = "linear", lower) {
    if (points.length < 2)
        return "";
    const top = linePath(points, curve);
    if (lower && lower.length === points.length) {
        const back = linePath([...lower].reverse(), curve).replace(/^M/, "L");
        return `${top}${back}Z`;
    }
    return `${top}L${fixed(points.at(-1).x)},${fixed(floor)}L${fixed(points[0].x)},${fixed(floor)}Z`;
}
/** Splits a series at missing values: a skipped month is a gap, never an interpolated trend. */
export function splitSegments(plots) {
    const segments = [];
    let current = [];
    for (const plot of plots) {
        if (plot === null) {
            if (current.length)
                segments.push(current);
            current = [];
            continue;
        }
        current.push(plot);
    }
    if (current.length)
        segments.push(current);
    return segments;
}
export function resolveLineGeometry({ categories, series, width, height, insets = chartRecipe.insets.plot, invert = false, stacked = false, valueLabels, ...domainOptions }) {
    validateChartSeries(categories, series);
    const totals = stacked ? stackValues(series) : null;
    // A stacked total has no single observation to set apart, so stacked charts plot every value on the line.
    const isLowSample = (item, i) => !stacked && item.lowSample?.[i] === true;
    const domainValues = totals ? totals.flatMap(row => row.map(cell => cell?.[1] ?? null)) : series.flatMap(item => item.values.map((value, i) => isLowSample(item, i) ? null : value));
    const domain = resolveChartDomain(domainValues, { includeZero: stacked || domainOptions.includeZero, ...domainOptions });
    // Domain and ticks do not depend on the plot box, so the label gutter is known before the plot is laid out.
    const ticks = niceTicks(domain[0], domain[1], 4, hasWholeValues(domainValues));
    const plot = { left: insets.left + (valueLabels ? valueAxisGutter(ticks, valueLabels) : 0), right: width - insets.right, top: insets.top, bottom: height - insets.bottom };
    const y = scaleLinear(domain, [plot.bottom, plot.top], invert);
    const xs = pointPositions(categories.length, [plot.left, plot.right]);
    const plots = series.map((item, s) => item.values.map((value, i) => {
        const top = totals ? totals[s][i]?.[1] : value;
        return isChartNumber(value) && isChartNumber(top) && !isLowSample(item, i) ? { index: i, seriesIndex: s, x: xs[i], y: y(top), value } : null;
    }));
    const lowSample = series.map((item, s) => item.values.map((value, i) => isChartNumber(value) && isLowSample(item, i) ? { index: i, seriesIndex: s, x: xs[i], y: Math.min(plot.bottom, Math.max(plot.top, y(value))), value } : null));
    const lower = totals ? series.map((_, s) => categories.map((__, i) => { const cell = totals[s][i]; return cell ? { index: i, seriesIndex: s, x: xs[i], y: y(cell[0]), value: cell[0] } : null; })) : null;
    const paintOrder = series.map((_, s) => s).sort((a, b) => Number(series[a].emphasis !== "context") - Number(series[b].emphasis !== "context"));
    return { plot, domain, ticks, xs, y, plots, lower, lowSample, paintOrder };
}
/** Cumulative [lower, upper] per series per category; missing values do not add to the stack. */
export function stackValues(series) {
    const length = series[0]?.values.length ?? 0, positive = new Array(length).fill(0), negative = new Array(length).fill(0);
    return series.map(item => item.values.map((value, i) => {
        if (!isChartNumber(value))
            return null;
        const base = value >= 0 ? positive[i] : negative[i], top = base + value;
        if (value >= 0)
            positive[i] = top;
        else
            negative[i] = top;
        return [base, top];
    }));
}
export function resolveBarGeometry({ categories, series, width, height, insets = chartRecipe.insets.plot, orientation = "vertical", layout = "grouped", valueLabels, ...domainOptions }) {
    validateChartSeries(categories, series);
    const stacks = layout === "stacked" ? stackValues(series) : null;
    const values = stacks ? stacks.flatMap(row => row.flatMap(cell => cell ? [cell[0], cell[1]] : [])) : series.flatMap(item => item.values);
    const domain = resolveChartDomain(values, { includeZero: true, ...domainOptions });
    const ticks = niceTicks(domain[0], domain[1], 4, hasWholeValues(values));
    const vertical = orientation === "vertical";
    // Value labels sit left of a vertical plot only; horizontal bars label categories there.
    const gutter = vertical && valueLabels ? valueAxisGutter(ticks, valueLabels) : 0;
    const plot = { left: insets.left + gutter, right: width - insets.right, top: insets.top, bottom: height - insets.bottom };
    const valueScale = vertical ? scaleLinear(domain, [plot.bottom, plot.top]) : scaleLinear(domain, [plot.left, plot.right]);
    const band = scaleBand(categories.length, vertical ? [plot.left, plot.right] : [plot.top, plot.bottom]);
    const thickness = Math.min(chartRecipe.bar.maxWidth * (layout === "grouped" ? series.length : 1), band.bandwidth);
    const each = layout === "grouped" ? Math.max(1, (thickness - chartRecipe.bar.groupGap * (series.length - 1)) / series.length) : thickness;
    const bars = [];
    series.forEach((item, s) => item.values.forEach((value, i) => {
        if (!isChartNumber(value))
            return;
        const [from, to] = stacks ? stacks[s][i] : [0, value];
        const a = valueScale(from), b = valueScale(to);
        const offset = band.center(i) - thickness / 2 + (layout === "grouped" ? s * (each + chartRecipe.bar.groupGap) : 0);
        bars.push(vertical
            ? { index: i, seriesIndex: s, value, x: offset, y: Math.min(a, b), width: each, height: Math.max(1, Math.abs(a - b)) }
            : { index: i, seriesIndex: s, value, x: Math.min(a, b), y: offset, width: Math.max(1, Math.abs(a - b)), height: each });
    }));
    return { plot, domain, ticks, bars, centers: categories.map((_, i) => band.center(i)), value: valueScale };
}
const polar = (cx, cy, r, angle) => ({ x: cx + r * Math.sin(angle), y: cy - r * Math.cos(angle) });
/** Annular sector from 12 o'clock clockwise. `innerRadius` 0 draws a pie wedge. */
export function arcPath(cx, cy, outerRadius, innerRadius, startAngle, endAngle) {
    const sweep = endAngle - startAngle;
    if (sweep >= Math.PI * 2 - 1e-6) {
        // A full circle cannot be one arc command; draw two halves.
        const mid = startAngle + Math.PI;
        return arcPath(cx, cy, outerRadius, innerRadius, startAngle, mid) + arcPath(cx, cy, outerRadius, innerRadius, mid, endAngle);
    }
    const large = sweep > Math.PI ? 1 : 0;
    const o0 = polar(cx, cy, outerRadius, startAngle), o1 = polar(cx, cy, outerRadius, endAngle);
    if (innerRadius <= 0)
        return `M${fixed(cx)},${fixed(cy)}L${fixed(o0.x)},${fixed(o0.y)}A${fixed(outerRadius)},${fixed(outerRadius)} 0 ${large} 1 ${fixed(o1.x)},${fixed(o1.y)}Z`;
    const i1 = polar(cx, cy, innerRadius, endAngle), i0 = polar(cx, cy, innerRadius, startAngle);
    return `M${fixed(o0.x)},${fixed(o0.y)}A${fixed(outerRadius)},${fixed(outerRadius)} 0 ${large} 1 ${fixed(o1.x)},${fixed(o1.y)}L${fixed(i1.x)},${fixed(i1.y)}A${fixed(innerRadius)},${fixed(innerRadius)} 0 ${large} 0 ${fixed(i0.x)},${fixed(i0.y)}Z`;
}
/** Negative and missing values are excluded: a share of a whole cannot be negative. */
export function resolvePieGeometry(values, { cx, cy, radius: outer, innerRadius = 0, padAngle = chartRecipe.pie.padAngle }) {
    const total = values.reduce((sum, value) => sum + (isChartNumber(value) && value > 0 ? value : 0), 0);
    if (total <= 0)
        return [];
    let angle = 0;
    const slices = [];
    values.forEach((value, index) => {
        if (!isChartNumber(value) || value <= 0)
            return;
        const sweep = value / total * Math.PI * 2, pad = slices.length || sweep < Math.PI * 2 ? Math.min(padAngle, sweep / 4) : 0;
        const start = angle + pad / 2, end = angle + sweep - pad / 2, mid = (start + end) / 2;
        slices.push({ index, value, percent: value / total * 100, startAngle: start, endAngle: end, path: arcPath(cx, cy, outer, innerRadius, start, end), centroid: polar(cx, cy, innerRadius > 0 ? (outer + innerRadius) / 2 : outer * 0.62, mid) });
        angle += sweep;
    });
    return slices;
}
/**
 * Radar (spider) chart. All axes share one domain (0..max by default) because the products'
 * ratings are on one 0–100 scale; per-axis scales would make the polygon area meaningless.
 */
export function resolveRadarGeometry({ categories, series, cx, cy, radius: outer, domain, levels = chartRecipe.radar.levels, labelOffset = chartRecipe.radar.labelOffset }) {
    validateChartSeries(categories, series);
    if (categories.length < 3)
        throw new RangeError("Radar chart needs at least three axes");
    const [min, max] = domain ?? [0, Math.max(...series.flatMap(item => item.values.filter(isChartNumber)), 1)];
    const step = Math.PI * 2 / categories.length;
    const axes = categories.map((label, index) => {
        const angle = index * step, end = polar(cx, cy, outer, angle), labelAt = polar(cx, cy, outer + labelOffset, angle);
        const sin = Math.sin(angle);
        return { index, label, angle, end, labelAt, anchor: Math.abs(sin) < 0.2 ? "middle" : sin > 0 ? "start" : "end" };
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
/** `yLabels` reserves the left gutter for the formatted y ticks; `insets.left` is then the margin outside them. */
export function resolveScatterGeometry({ points, width, height, insets = chartRecipe.insets.axis, xDomain, yDomain, yLabels }) {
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
export function nearestChartIndex(xs, x, available) {
    const candidates = available ?? xs.map((_, i) => i);
    let best = null, distance = Infinity;
    for (const index of candidates) {
        const d = Math.abs(xs[index] - x);
        if (d < distance) {
            distance = d;
            best = index;
        }
    }
    return best;
}
export function nearestScatterPoint(points, x, y, maxDistance = 32) {
    let best = null, distance = maxDistance * maxDistance;
    points.forEach((p, i) => { const d = (p.px - x) ** 2 + (p.py - y) ** 2; if (d <= distance) {
        distance = d;
        best = i;
    } });
    return best;
}
/** Adjustable-role step (VoiceOver swipe, arrow keys) over observed indices only. */
export function stepChartIndex(available, current, direction) {
    if (!available.length)
        return null;
    if (current === null)
        return direction > 0 ? available[0] : available.at(-1);
    const position = available.indexOf(current);
    return available[Math.min(available.length - 1, Math.max(0, (position < 0 ? 0 : position) + direction))];
}
export function observedIndices(series) {
    const length = series[0]?.values.length ?? 0;
    return Array.from({ length }, (_, i) => i).filter(i => series.some(item => isChartNumber(item.values[i])));
}
/** Index of the highest and lowest observation of one series (stock-chart high/low markers). */
export function seriesExtremes(values) {
    let max = -1, min = -1;
    values.forEach((value, i) => {
        if (!isChartNumber(value))
            return;
        if (max < 0 || value > values[max])
            max = i;
        if (min < 0 || value < values[min])
            min = i;
    });
    return max < 0 ? null : { max, min };
}
/**
 * Text alternative for an image-like chart: every category's values in order, product-formatted.
 * Products pass localized `format`; HJM never formats numbers into a language itself.
 */
export function describeChart(categories, series, format, missing) {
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
        "every-chart-exposes-a-product-formatted-text-alternative",
        "radar-axes-share-one-domain",
        "pie-slices-ignore-negative-and-missing-values",
    ],
};
/** Excluding a slice changes the denominator; selecting one only emphasizes it (Lucian 097). */
export function resolvePieVisibility(data, excludedIds = []) {
    const ids = new Set(data.map(datum => datum.id)), excluded = new Set(excludedIds);
    if (ids.size !== data.length || data.some(datum => !datum.id.trim()))
        throw new TypeError("Pie data requires distinct nonempty ids");
    if (excluded.size !== excludedIds.length || excludedIds.some(id => !ids.has(id)))
        throw new TypeError("Excluded pie ids must be distinct known ids");
    // Keep the existing geometry contract: negative/nonfinite/missing values never enter a share.
    const values = data.map(datum => excluded.has(datum.id) || !isChartNumber(datum.value) || datum.value < 0 ? null : datum.value);
    const total = values.reduce((sum, value) => sum + (value ?? 0), 0);
    if (!Number.isFinite(total))
        throw new RangeError("Pie total must be finite");
    return { values, total, includedCount: data.length - excluded.size, observedCount: values.filter(value => value !== null).length };
}
/** Match both actual polyline vertices before period morphing. Union knots preserve
 * every observation for linear paths; work is bounded by the caller for large data. */
export function prepareChartLineMorph(from, to) {
    if (from.length < 2 || to.length < 2)
        return null;
    const knots = [...new Set([...from.map((_, i) => i / (from.length - 1)), ...to.map((_, i) => i / (to.length - 1))])].sort((a, b) => a - b);
    const sample = (points, position) => {
        const index = position * (points.length - 1), start = Math.floor(index), end = Math.min(points.length - 1, start + 1), t = index - start;
        return { x: points[start].x + (points[end].x - points[start].x) * t, y: points[start].y + (points[end].y - points[start].y) * t };
    };
    const first = knots.map(k => sample(from, k)), last = knots.map(k => sample(to, k));
    return (progress) => {
        const t = Math.max(0, Math.min(1, progress));
        return first.map((point, i) => ({ x: point.x + (last[i].x - point.x) * t, y: point.y + (last[i].y - point.y) * t }));
    };
}
//# sourceMappingURL=chart.js.map