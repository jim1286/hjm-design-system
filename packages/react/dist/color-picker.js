"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { holdRangeOnChord } from "./internal/key-chord.js";
import { colorPickerRecipe, normalizePickerColor, pickerHexFromHsv, pickerHsv, pickerHueColor, pickerHueStops, pickerOpacity, resolveColorSwatchPitch, withPickerOpacity, } from "@hjmds/design-contracts/components/color-picker";
/** Shared by the picker and the swatches, which products also place on their own. */
const edgeLine = `inset 0 0 0 ${colorPickerRecipe.edge.width}px color-mix(in srgb, var(--hjm-color-${colorPickerRecipe.edge.color}) ${colorPickerRecipe.edge.opacity * 100}%, transparent)`;
const hueGradient = `linear-gradient(to right, ${pickerHueStops.map(stop => `${stop.color} ${stop.offset * 100}%`).join(", ")})`;
/**
 * Controlled sRGB HEX value edited as HSV: a saturation/brightness area, a hue bar, an optional opacity bar, HEX text
 * and preset swatches. Invalid text stays local until corrected or escaped.
 */
export function ColorPicker({ label, labels, value, onValueChange, onDraftValidityChange, alpha = false, disabled = false, presets = [], getPresetLabel, layoutStyle }) {
    const color = normalizePickerColor(value, alpha);
    const palette = [...new Set(presets.map(preset => normalizePickerColor(preset, alpha)))];
    if (![label, labels.hex, labels.hue, labels.saturation, labels.brightness, labels.opacity, labels.invalid].every(text => text.trim()))
        throw new TypeError("ColorPicker labels must not be empty");
    if (palette.length && !labels.presets?.trim())
        throw new TypeError("ColorPicker presets need labels.presets");
    const id = useId();
    const opaque = color.slice(0, 7);
    const suffix = alpha ? color.slice(7) : "";
    const [hsv, setHsv] = useState(() => pickerHsv(color));
    const hsvRef = useRef(hsv);
    hsvRef.current = hsv;
    // An external value replaces the HSV only when it names a different colour, so hue survives black and greys.
    useEffect(() => { setHsv(previous => pickerHexFromHsv(previous) === opaque ? previous : pickerHsv(opaque, previous)); }, [opaque]);
    const [draft, setDraft] = useState(color);
    const [invalid, setInvalid] = useState(false);
    // Enter consumes this edit; its following blur must not resend a deferred controlled request.
    const draftChanged = useRef(false);
    useEffect(() => { setDraft(color); setInvalid(false); draftChanged.current = false; }, [color]);
    function parse(text) {
        try {
            // A typed 3/6-digit HEX names only the hue. Keep the current opacity instead of resetting it to 100%;
            // an 8-digit HEX still sets alpha explicitly (2026-09-30 review).
            const digits = text.trim().replace(/^#/, "").length;
            return alpha && (digits === 3 || digits === 6) ? normalizePickerColor(text, false) + suffix : normalizePickerColor(text, alpha);
        }
        catch {
            return undefined;
        }
    }
    // A press blurs the field first on Web, so a code still commits on Enter or blur and Escape can undo it; Native
    // reports a complete code as it is typed because a save button there leaves the field focused.
    const draftValid = parse(draft) !== undefined;
    const draftValidityListener = useRef(onDraftValidityChange);
    draftValidityListener.current = onDraftValidityChange;
    const reportedDraftValidity = useRef(true);
    useEffect(() => {
        if (reportedDraftValidity.current === draftValid)
            return;
        reportedDraftValidity.current = draftValid;
        draftValidityListener.current?.(draftValid);
    }, [draftValid]);
    function emit(next) { if (disabled)
        return; draftChanged.current = false; setDraft(next); setInvalid(false); if (next !== color)
        onValueChange(next); }
    function emitHsv(next) { if (disabled)
        return; setHsv(next); hsvRef.current = next; emit(pickerHexFromHsv(next) + suffix); }
    function commit() {
        if (disabled)
            return;
        const next = parse(draft);
        if (next === undefined) {
            setInvalid(true);
            return;
        }
        emit(next);
    }
    // The area is one pointer surface; keyboard and assistive technology use the two channel sliders inside it.
    const pointer = useRef(null);
    function fromPointer(event) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height)
            return;
        const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
        const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
        emitHsv({ ...hsvRef.current, saturation: x * 100, brightness: (1 - y) * 100 });
    }
    const opacity = pickerOpacity(color);
    const style = {
        ...layoutStyle,
        "--hjm-color-picker-target": `${colorPickerRecipe.minTargetSize}px`,
        "--hjm-color-picker-hue": pickerHueColor(hsv.hue),
        "--hjm-color-picker-opaque": opaque,
        "--hjm-color-picker-current": color,
        "--hjm-color-picker-hue-gradient": hueGradient,
        "--hjm-color-picker-area-ratio": String(colorPickerRecipe.area.aspectRatio),
        "--hjm-color-picker-area-max": `${colorPickerRecipe.area.maxHeight}px`,
        "--hjm-color-picker-column": `${colorPickerRecipe.columns.minWidth}px`,
        "--hjm-color-picker-column-gap": `${colorPickerRecipe.columns.gap}px`,
        "--hjm-color-picker-edge": edgeLine,
        "--hjm-color-picker-ring": colorPickerRecipe.thumb.ring,
        "--hjm-color-picker-outline": `0 0 0 ${colorPickerRecipe.thumb.outlineWidth}px ${colorPickerRecipe.thumb.outlineColor}`,
        "--hjm-color-picker-area-thumb": `${colorPickerRecipe.area.thumbDiameter}px`,
        "--hjm-color-picker-bar": `${colorPickerRecipe.bar.height}px`,
        "--hjm-color-picker-bar-thumb": `${colorPickerRecipe.bar.thumbDiameter}px`,
        "--hjm-color-picker-preview": `${colorPickerRecipe.preview.size}px`,
    };
    return _jsxs("fieldset", { className: "hjm-color-picker", style: style, "data-hjm-color-picker": true, disabled: disabled, children: [_jsx("legend", { children: label }), _jsxs("div", { className: "hjm-color-picker__body", children: [_jsxs("div", { className: "hjm-color-picker__area", dir: "ltr", "data-disabled": disabled || undefined, onPointerDown: event => {
                            if (disabled || pointer.current !== null || event.button !== 0)
                                return;
                            event.preventDefault();
                            pointer.current = event.pointerId;
                            event.currentTarget.setPointerCapture(event.pointerId);
                            event.currentTarget.querySelector("input")?.focus({ preventScroll: true });
                            fromPointer(event);
                        }, onPointerMove: event => { if (pointer.current === event.pointerId)
                            fromPointer(event); }, onPointerUp: event => { if (pointer.current === event.pointerId)
                            pointer.current = null; }, onPointerCancel: event => { if (pointer.current === event.pointerId)
                            pointer.current = null; }, children: [_jsx("span", { className: "hjm-color-picker__area-thumb", "aria-hidden": "true", style: { insetInlineStart: `${hsv.saturation}%`, insetBlockStart: `${100 - hsv.brightness}%` } }), _jsx("input", { className: "hjm-visually-hidden", type: "range", min: 0, max: 100, step: colorPickerRecipe.step, value: Math.round(hsv.saturation), "aria-label": labels.saturation, "aria-valuetext": `${Math.round(hsv.saturation)}%`, onKeyDown: holdRangeOnChord, onChange: event => emitHsv({ ...hsvRef.current, saturation: Number(event.target.value) }) }), _jsx("input", { className: "hjm-visually-hidden", type: "range", min: 0, max: 100, step: colorPickerRecipe.step, value: Math.round(hsv.brightness), "aria-label": labels.brightness, "aria-valuetext": `${Math.round(hsv.brightness)}%`, onKeyDown: holdRangeOnChord, onChange: event => emitHsv({ ...hsvRef.current, brightness: Number(event.target.value) }) })] }), _jsxs("div", { className: "hjm-color-picker__controls", children: [_jsx("input", { className: "hjm-color-picker__bar hjm-color-picker__bar--hue", dir: "ltr", type: "range", min: 0, max: 360, step: 1, value: Math.round(hsv.hue), "aria-label": labels.hue, "aria-valuetext": `${Math.round(hsv.hue)}°`, onKeyDown: holdRangeOnChord, onChange: event => emitHsv({ ...hsvRef.current, hue: Number(event.target.value) }) }), alpha && _jsx("input", { className: "hjm-color-picker__bar hjm-color-picker__bar--alpha", dir: "ltr", type: "range", min: 0, max: 100, step: 1, value: opacity, "aria-label": labels.opacity, "aria-valuetext": `${opacity}%`, onKeyDown: holdRangeOnChord, onChange: event => emit(withPickerOpacity(color, Number(event.target.value))) }), _jsxs("div", { className: "hjm-color-picker__row", children: [_jsx("span", { className: "hjm-color-picker__preview", "aria-hidden": "true" }), _jsxs("label", { className: "hjm-color-picker__hex", children: [_jsx("span", { children: labels.hex }), _jsx("input", { type: "text", dir: "ltr", value: draft, autoCapitalize: "none", autoCorrect: "off", spellCheck: false, autoComplete: "off", "aria-invalid": invalid || undefined, "aria-describedby": invalid ? `${id}-error` : undefined, onChange: event => { draftChanged.current = true; setDraft(event.target.value); setInvalid(false); }, onBlur: () => { if (draftChanged.current)
                                                    commit(); }, onKeyDown: event => { if (event.nativeEvent.isComposing || event.keyCode === 229)
                                                    return; if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    commit();
                                                } if (event.key === "Escape" && (invalid || draft !== color)) {
                                                    event.preventDefault();
                                                    draftChanged.current = false;
                                                    setDraft(color);
                                                    setInvalid(false);
                                                } } })] }), alpha && _jsxs("output", { className: "hjm-color-picker__opacity", dir: "ltr", children: [opacity, "%"] })] }), invalid && _jsx("p", { id: `${id}-error`, role: "alert", className: "hjm-color-picker__error", children: labels.invalid }), palette.length > 0 && _jsx(ColorSwatchPicker, { label: labels.presets, colors: palette, value: color, alpha: alpha, disabled: disabled, onValueChange: emit, ...(getPresetLabel ? { getColorLabel: getPresetLabel } : {}) })] })] })] });
}
/**
 * A single choice among colour swatches with native radio semantics (arrow keys move the selection). Shared by
 * ColorPicker presets and quick colour rows such as a drawing toolbar, so products do not rebuild swatch buttons.
 */
export function ColorSwatchPicker({ label, colors, value, onValueChange, alpha = false, disabled = false, getColorLabel, layout = "wrap", labelVisibility = "visible", layoutStyle }) {
    if (!label.trim())
        throw new TypeError("ColorSwatchPicker label must not be empty");
    const name = useId();
    const swatches = [...new Set(colors.map(color => normalizePickerColor(color, alpha)))];
    const selected = value === null ? null : normalizePickerColor(value, alpha);
    const { swatch } = colorPickerRecipe;
    const list = useRef(null);
    const [pitch, setPitch] = useState(swatch.target);
    const count = swatches.length;
    useLayoutEffect(() => {
        const row = list.current;
        if (layout !== "scroll" || !row)
            return;
        const measure = () => setPitch(resolveColorSwatchPitch(row.clientWidth, count));
        measure();
        if (typeof ResizeObserver === "undefined")
            return;
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        return () => observer.disconnect();
    }, [layout, count]);
    return _jsxs("fieldset", { className: "hjm-color-swatches", "data-layout": layout, disabled: disabled, style: { ...layoutStyle, "--hjm-color-swatch-target": `${swatch.target}px`, "--hjm-color-swatch-size": `${swatch.diameter}px`, "--hjm-color-swatch-ring": `${swatch.ringWidth}px`, "--hjm-color-swatch-edge": edgeLine, "--hjm-color-swatch-gap": `${swatch.ringGap}px`, "--hjm-color-swatch-pitch": `${pitch}px` }, children: [_jsx("legend", { className: labelVisibility === "hidden" ? "hjm-visually-hidden" : undefined, children: label }), _jsx("div", { className: "hjm-color-swatches__list", ref: list, children: swatches.map(color => _jsxs("label", { className: "hjm-color-swatches__item", children: [_jsx("input", { type: "radio", className: "hjm-visually-hidden", name: name, value: color, checked: color === selected, "aria-label": getColorLabel?.(color) ?? color, onChange: () => { if (!disabled && color !== selected)
                                onValueChange(color); } }), _jsx("span", { className: "hjm-color-swatches__swatch", "aria-hidden": "true", style: { "--hjm-color-swatch": color } })] }, color)) })] });
}
//# sourceMappingURL=color-picker.js.map