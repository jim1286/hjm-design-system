"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { glyph } from "@hjmds/design-contracts/foundations";
import { Bell, Check, Info, OctagonAlert, TriangleAlert, X } from "lucide";
import { wordFloor } from "./internal/word-floor.js";
import { ActionRow } from "./internal/action-row.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { emptyStateRecipe, noticeRecipe, progressRecipe, resolveProgressSegments, skeletonRecipe, } from "@hjmds/design-contracts/recipes";
import { resolveResultDescriptor, resultRecipe, } from "@hjmds/design-contracts/components/result";
import { forwardRef, useContext, useId, } from "react";
import { resolveDefaultButtonShape } from "@hjmds/design-contracts/recipes/base";
import { DesignProfileContext, classNames } from "./internal.js";
import { isProgressNumber, ProgressAuxiliaryValue } from "./internal/progress-value.js";
import { Button } from "./actions.js";
import { Text } from "./layout.js";
import { Badge } from "./display.js";
const noticeGlyphs = { info: Info, success: Check, warning: TriangleAlert, attention: Bell, danger: OctagonAlert };
export const Notice = forwardRef(function Notice({ title, description, action, icon, tone = noticeRecipe.defaults.tone, appearance = noticeRecipe.defaults.appearance, className, layoutStyle, ...props }, ref) {
    const urgent = tone === "danger";
    const mark = icon === undefined && appearance === "panel" ? _jsx(LucideGlyph, { node: noticeGlyphs[tone], size: glyph[noticeRecipe.iconSize] }) : icon;
    return (_jsxs("section", { ...props, style: { ...props.style, ...layoutStyle }, ref: ref, className: classNames("hjm-notice", className), "data-tone": tone, "data-appearance": appearance, role: urgent ? "alert" : "status", "aria-live": props["aria-live"] ?? (urgent ? "assertive" : "polite"), children: [mark ? _jsx("div", { className: "hjm-notice__icon", "aria-hidden": "true", children: mark }) : null, _jsxs("div", { className: "hjm-notice__content", children: [appearance === "status" ? _jsx(Badge, { tone: tone, size: "small", children: title }) : _jsx("strong", { className: "hjm-notice__title", children: title }), description ? _jsx("div", { className: "hjm-notice__description", children: description }) : null] }), action ? _jsx("div", { className: "hjm-notice__action", children: action }) : null] }));
});
export const EmptyState = forwardRef(function EmptyState({ title, description, action, icon, illustration, preview, density = emptyStateRecipe.defaults.density, className, layoutStyle, ...props }, ref) {
    return (_jsxs("div", { ...props, style: { ...props.style, ...layoutStyle }, ref: ref, className: classNames("hjm-empty-state", className), "data-density": density, role: "status", children: [preview ? _jsx("div", { className: "hjm-empty-state__preview", "aria-hidden": "true", inert: true, children: preview }) : null, icon ? _jsx("div", { className: "hjm-empty-state__icon", "aria-hidden": "true", children: icon }) : null, illustration ? _jsx("div", { "aria-hidden": "true", children: illustration }) : null, _jsx("strong", { className: "hjm-empty-state__title", ...wordFloor(title), children: title }), description ? _jsx("div", { className: "hjm-empty-state__description", ...wordFloor(description), children: description }) : null, action ? _jsx("div", { className: "hjm-empty-state__action", children: action }) : null] }));
});
const resultGlyphs = { success: Check, failure: X, info: Info };
/** A terminal flow outcome. EmptyState remains reserved for fillable content. */
export const Result = forwardRef(function Result({ status, title, description, actions, headingLevel = 2, icon, className, role, layoutStyle, ...props }, ref) {
    const result = resolveResultDescriptor({
        status,
        title,
        ...(description === undefined ? {} : { description }),
        ...(actions === undefined ? {} : { actions }),
    });
    const Heading = headingLevel === 1 ? "h1" : "h2";
    return (_jsxs("div", { ...props, style: { ...props.style, ...layoutStyle }, ref: ref, className: classNames("hjm-result", className), "data-status": result.status, role: role ?? (result.status === "failure" ? "alert" : "status"), children: [_jsx("span", { className: "hjm-result__icon", "aria-hidden": "true", children: icon ?? _jsx(LucideGlyph, { node: resultGlyphs[result.status], size: glyph[resultRecipe.mark.size], strokeWidth: resultRecipe.mark.strokeWidth }) }), _jsx(Heading, { className: "hjm-result__title", children: result.title }), result.description ? (_jsx("p", { className: "hjm-result__description", children: result.description })) : null, result.primaryAction || result.secondaryAction ? (_jsxs(ActionRow, { className: "hjm-result__actions", capped: true, lone: "own", children: [result.secondaryAction ? (_jsx(Button, { "aria-label": result.secondaryAction.accessibilityLabel, onClick: result.secondaryAction.onAction, tone: "secondary", children: result.secondaryAction.label })) : null, result.primaryAction ? (_jsx(Button, { "aria-label": result.primaryAction.accessibilityLabel, onClick: result.primaryAction.onAction, children: result.primaryAction.label })) : null] })) : null] }));
});
export const Progress = forwardRef(function Progress({ label, value, valueText, segments, showValue = progressRecipe.defaults.showValue, max = progressRecipe.defaults.max, size = progressRecipe.defaults.size, tone = progressRecipe.defaults.tone, shape = progressRecipe.defaults.shape, children, className, layoutStyle, ...props }, ref) {
    if (typeof max !== "number" || !Number.isFinite(max) || max <= 0) {
        throw new RangeError("Progress max must be a positive finite number");
    }
    if (value !== undefined && !Number.isFinite(value)) {
        throw new RangeError("Progress value must be a finite number");
    }
    // 12 of a goal of 10 is real data: the bar is full and the text keeps the value given (2026-12-24).
    const filled = value === undefined ? undefined : Math.min(max, Math.max(0, value));
    const segmentFills = resolveProgressSegments(value, max, segments, shape);
    const labelId = useId();
    const auxiliary = useContext(ProgressAuxiliaryValue);
    // usage/components/progress.md: valueText defaults to the percentage. Only Native applied it, so the same
    // StepPlayer/ScrollProgress inputs showed "0%" on Native and nothing on Web (2026-10-17 review F N4).
    const resolvedValueText = valueText ?? (value === undefined ? undefined : `${Math.round((value / max) * 100)}%`);
    const diameter = progressRecipe.circular.sizes[size];
    const strokeWidth = progressRecipe.circular.strokeWidth[size];
    return (_jsxs("div", { className: classNames("hjm-progress", className), "data-size": size, "data-tone": tone, "data-shape": shape, "data-segmented": segmentFills ? "true" : undefined, "data-state": value === undefined ? "indeterminate" : "determinate", 
        // `layoutStyle` lands on this frame, not on the native <progress> that
        // receives the rest props, so placement moves the label and bar together.
        style: {
            ...layoutStyle,
            ...(shape === "circular" ? { "--hjm-progress-diameter": `${diameter}px`, "--hjm-progress-stroke": `${strokeWidth}px` } : {}),
            // Conic sweep instead of an SVG arc: the same token drives the ring, the segments and the bar's least width, and
            // no second color pipeline appears. An unknown value leaves it unset (styles.css draws the quarter),
            // so the first known value is drawn at once instead of moving from the quarter.
            ...(filled === undefined ? {} : { "--hjm-progress-sweep": `${(filled / max) * 100}%` }),
        }, children: [label === undefined ? null : (_jsxs("span", { className: "hjm-progress__copy", children: [_jsx(Text, { id: labelId, variant: "label", children: label }), !showValue || !resolvedValueText ? null : size !== "small" && !auxiliary && isProgressNumber(resolvedValueText)
                        ? _jsx(Text, { className: "hjm-progress__amount", variant: progressRecipe.value.textVariant, tone: "primary", numeric: "tabular", style: { fontWeight: progressRecipe.value.fontWeight }, children: resolvedValueText })
                        : _jsx(Text, { variant: progressRecipe.value.wordedVariant, tone: "muted", numeric: "tabular", children: resolvedValueText })] })), shape === "circular" ? (_jsx("span", { className: "hjm-progress__ring", "aria-hidden": "true", children: children ? _jsx("span", { className: "hjm-progress__ring-content", children: children }) : null })) : null, segmentFills ? _jsx("span", { className: "hjm-progress__segments", "aria-hidden": "true", style: { gap: progressRecipe.segmented.gap, height: progressRecipe.sizes[size] }, children: segmentFills.map((_, index) => {
                    const share = `(var(--hjm-progress-sweep) * ${segmentFills.length} - ${index * 100}%)`;
                    return _jsx("span", { children: _jsx("i", { style: { width: `clamp(0%, calc${share}, 100%)`, minWidth: `clamp(0px, calc(${share} * 100), var(--hjm-progress-height))` } }) }, index);
                }) }) : null, _jsx("progress", { ...props, ref: ref, className: "hjm-progress__native", max: max, ...(filled === undefined ? {} : { value: filled }), "aria-labelledby": props["aria-labelledby"] ?? (props["aria-label"] === undefined ? labelId : undefined), "aria-valuetext": resolvedValueText })] }));
});
export { Spinner } from "./internal/spinner.js";
export const Skeleton = forwardRef(function Skeleton({ shape = skeletonRecipe.defaults.shape, animated = skeletonRecipe.defaults.animated, lines = skeletonRecipe.defaults.lines, buttonShape, width, height, className, style, layoutStyle, ...props }, ref) {
    const profile = useContext(DesignProfileContext);
    const standInShape = buttonShape ?? profile?.controls?.button?.shape ?? resolveDefaultButtonShape(profile?.tokens.radius);
    const lineCount = shape === "text" ? Math.max(1, Math.floor(lines)) : 1;
    if (lineCount > 1) {
        // One pulse on the group keeps the lines in phase; the bars themselves do not animate.
        return (_jsx("span", { ...props, ref: ref, className: classNames("hjm-skeleton-lines", className), "data-animated": animated, "aria-hidden": "true", style: { width, ...style, ...layoutStyle }, children: Array.from({ length: lineCount }, (_, index) => (_jsx("span", { className: "hjm-skeleton", "data-shape": "text", "data-last": index === lineCount - 1 || undefined, style: { height } }, index))) }));
    }
    return (_jsx("span", { ...props, ref: ref, className: classNames("hjm-skeleton", className), "data-shape": shape, "data-button-shape": shape === "button" ? standInShape : undefined, "data-animated": animated, "aria-hidden": "true", style: { width, height, ...style, ...layoutStyle } }));
});
// ActivityChip is a feedback-category status trigger (its panel is the Toast in this module). Also exported here so
// apps can import it from an existing subpath: Next dev with HJM_LOCAL_SOURCE rejected the new ./activity-chip
// subpath before aliasing because the installed release lacks it (BurnTok 2026-10-10).
export { ActivityChip } from "./activity-chip.js";
export { PendingContent } from "./internal/pending-content.js";
//# sourceMappingURL=feedback.js.map