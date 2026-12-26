"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useId, useRef } from "react";
import { ratingRecipe, resolveRating, resolveRatingSize } from "@hjmds/design-contracts/reference-controls";
import { control } from "@hjmds/design-contracts/foundations";
import { Button } from "./actions.js";
import { isolateValue } from "./internal/isolate-value.js";
import { Star as StarNode } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
/** Star size in em of the 16px root, so it scales with text as the 1.75em (28px) star always did. */
function Star({ fraction, size }) {
    return _jsxs("span", { "aria-hidden": "true", style: { pointerEvents: "none", position: "relative", display: "inline-flex", fontSize: `${size / 16}em`, color: "var(--hjm-color-content-brand, currentColor)" }, children: [_jsx(LucideGlyph, { node: StarNode }), _jsx("span", { style: { position: "absolute", inset: 0, width: `${fraction * 100}%`, overflow: "hidden" }, children: _jsx(LucideGlyph, { node: StarNode, filled: true }) })] });
}
/** Controlled score input, with a distinct non-interactive average representation. */
export function Rating(props) {
    const { label, value, readOnly = false, disabled = false, getValueLabel, clearLabel, name, layoutStyle, valueLabelVisibility = ratingRecipe.defaults.valueLabelVisibility } = props;
    const { max, fractions, size } = resolveRating(props);
    const metrics = resolveRatingSize(size);
    const id = useId();
    const firstOption = useRef(null);
    const valueLabel = getValueLabel(value);
    if (!valueLabel.trim() || (clearLabel !== undefined && !clearLabel.trim()))
        throw new TypeError("Rating text must not be empty");
    const showValue = valueLabelVisibility === "visible";
    const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: `var(--hjm-space-${metrics.gapToken})` };
    if (readOnly)
        return _jsxs("div", { role: "img", "aria-label": `${label}: ${valueLabel}`, "data-size": size, style: { ...row, ...layoutStyle }, children: [fractions.map((fraction, index) => _jsx(Star, { fraction: fraction, size: metrics.star }, index)), showValue ? _jsx("span", { "aria-hidden": "true", style: size === "small" ? { fontSize: "var(--hjm-type-caption-size)", lineHeight: "var(--hjm-type-caption-line-height)" } : undefined, children: isolateValue(valueLabel) }) : null] });
    return _jsxs("fieldset", { className: "hjm-rating-control", disabled: disabled, style: { border: 0, margin: 0, padding: 0, minWidth: 0, ...layoutStyle }, children: [_jsx("legend", { children: label }), _jsx("div", { style: { ...row, gap: 0, marginInlineStart: -(control.minTouchTarget - metrics.star) / 2 }, children: Array.from({ length: max }, (_, index) => {
                    const score = index + 1;
                    const optionLabel = getValueLabel(score);
                    if (!optionLabel.trim())
                        throw new TypeError("Rating option text must not be empty");
                    return _jsxs("label", { className: "hjm-rating__option", children: [_jsx("input", { ref: index === 0 ? firstOption : undefined, type: "radio", name: name ?? id, value: score, checked: value === score, "aria-label": optionLabel, onChange: () => { if (!disabled)
                                    props.onValueChange?.(score); } }), _jsx(Star, { fraction: fractions[index], size: metrics.star })] }, score);
                }) }), showValue ? _jsx("div", { role: "status", children: isolateValue(valueLabel) }) : null, clearLabel ? _jsx(Button, { tone: "ghost", disabled: disabled || value === null, onClick: () => {
                    // Clearing disables this button. Move focus before the controlled update so
                    // keyboard users can choose again instead of losing their place to body.
                    firstOption.current?.focus();
                    props.onValueChange?.(null);
                }, children: clearLabel }) : null] });
}
//# sourceMappingURL=rating.js.map