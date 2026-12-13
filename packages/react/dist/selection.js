"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Grid } from "./layout.js";
import { Button } from "./actions.js";
import { useDesignProfileDefaults } from "./internal.js";
import { chipRecipe, iconRecipe, segmentedControlRecipe, selectionControlRecipe, selectionGroupRecipe, switchRecipe, } from "@hjmds/design-contracts/recipes";
import { Check } from "lucide";
import { CheckGlyph, LucideGlyph } from "./internal/lucide-glyph.js";
import { resolveControlAccessibleName, reconcileCheckboxSelection, reconcileRadioSelection, resolveInitialRadioValue, toggleCheckboxSelection, validateCheckboxSelection, validateRadioSelection, } from "@hjmds/design-contracts/behaviors";
import { forwardRef, useEffect, useLayoutEffect, useId, useRef, } from "react";
import { classNames, composeRefs, useControllableState } from "./internal.js";
import { FieldError } from "./internal/field-error.js";
/** Action/filter chip with explicit selection semantics and no hidden state. */
export const Chip = forwardRef(function Chip({ label, size = chipRecipe.defaults.size, leading, trailing, renderSelectionIndicator, selectionMode = "action", selectionTone = "neutral", selected, onSelectedChange, onPress, disabled, className, layoutStyle, style, ...props }, ref) {
    const selectable = selectionMode !== "action";
    const active = selectable && selected === true;
    return (_jsxs("button", { ...props, style: { ...style, ...layoutStyle }, ref: ref, "aria-checked": selectable ? active : undefined, className: classNames("hjm-chip", className), "data-selected": active || undefined, "data-selection-tone": selectionTone === "brand" ? "brand" : undefined, "data-size": size, disabled: disabled, onClick: (event) => {
            onPress?.(event);
            if (!event.defaultPrevented && selectable)
                onSelectedChange?.(!active);
        }, role: selectionMode === "single" ? "radio" : selectionMode === "multiple" ? "checkbox" : undefined, type: "button", children: [active ? (_jsx("span", { "aria-hidden": "true", className: "hjm-chip__indicator", children: renderSelectionIndicator?.({
                    selected: true,
                    color: "currentColor",
                    size: iconRecipe.sizes[chipRecipe.selectionIndicator.glyph],
                }) ?? _jsx(LucideGlyph, { node: Check }) })) : null, leading === undefined ? null : _jsx("span", { "aria-hidden": "true", className: "hjm-chip__leading", children: leading }), _jsx("span", { className: "hjm-chip__label", children: label }), trailing === undefined ? null : _jsx("span", { "aria-hidden": "true", className: "hjm-chip__trailing", children: trailing })] }));
});
export const Checkbox = forwardRef(function Checkbox({ label, description, checked: checkedProp, defaultChecked = false, indeterminate = false, onCheckedChange, onChange, disabled, readOnly = false, presentation = selectionControlRecipe.defaults.presentation, size = selectionControlRecipe.defaults.size, renderLeading, className, onClick, layoutStyle, ...props }, forwardedRef) {
    const [checked, setChecked] = useControllableState({
        ...(checkedProp === undefined ? {} : { value: checkedProp }),
        defaultValue: defaultChecked,
        ...(onCheckedChange === undefined ? {} : { onChange: onCheckedChange }),
    });
    const inputRef = useRef(null);
    useEffect(() => {
        if (inputRef.current)
            inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);
    const selected = checked || indeterminate;
    const leadingSize = iconRecipe.sizes[selectionControlRecipe.leading.size];
    return (_jsxs("label", { className: classNames("hjm-choice", className), style: layoutStyle, "data-kind": "checkbox", "data-state": indeterminate ? "mixed" : checked ? "checked" : "unchecked", "data-disabled": disabled || undefined, "data-readonly": readOnly || undefined, "data-presentation": presentation, "data-size": size, children: [_jsx("input", { ...props, ref: composeRefs(inputRef, forwardedRef), className: "hjm-choice__input", type: "checkbox", checked: checked, disabled: disabled, "aria-readonly": readOnly || undefined, "aria-checked": indeterminate ? "mixed" : checked, onClick: (event) => {
                    onClick?.(event);
                    if (readOnly)
                        event.preventDefault();
                }, onChange: (event) => {
                    if (!readOnly)
                        setChecked(event.currentTarget.checked);
                    onChange?.(event);
                } }), _jsx("span", { className: "hjm-choice__indicator", "aria-hidden": "true", children: _jsx(CheckGlyph, { state: indeterminate ? "mixed" : checked }) }), renderLeading ? (_jsx("span", { className: "hjm-choice__leading", "aria-hidden": "true", children: renderLeading({
                    selected,
                    color: "currentColor",
                    size: leadingSize,
                }) })) : null, _jsxs("span", { className: "hjm-choice__copy", children: [_jsx("span", { children: label }), description ? _jsx("span", { className: "hjm-choice__description", children: description }) : null] })] }));
});
/** Native radio item primitive. Use RadioGroup when the renderer owns group state. */
export const Radio = forwardRef(function Radio({ label, description, checked: checkedProp, defaultChecked = false, onCheckedChange, onChange, disabled, readOnly = false, presentation = selectionControlRecipe.defaults.presentation, size = selectionControlRecipe.defaults.size, renderLeading, className, onClick, layoutStyle, ...props }, ref) {
    const [checked, setChecked] = useControllableState({
        ...(checkedProp === undefined ? {} : { value: checkedProp }),
        defaultValue: defaultChecked,
        ...(onCheckedChange === undefined
            ? {}
            : { onChange: (next) => next && onCheckedChange(true) }),
    });
    return (_jsxs("label", { className: classNames("hjm-choice", className), style: layoutStyle, "data-kind": "radio", "data-state": checked ? "checked" : "unchecked", "data-disabled": disabled || undefined, "data-readonly": readOnly || undefined, "data-presentation": presentation, "data-size": size, children: [_jsx("input", { ...props, ref: ref, className: "hjm-choice__input", type: "radio", checked: checked, disabled: disabled, "aria-readonly": readOnly || undefined, onClick: (event) => {
                    onClick?.(event);
                    if (readOnly)
                        event.preventDefault();
                }, onChange: (event) => {
                    if (!readOnly && event.currentTarget.checked)
                        setChecked(true);
                    onChange?.(event);
                } }), _jsx("span", { className: "hjm-choice__indicator", "aria-hidden": "true" }), renderLeading ? (_jsx("span", { className: "hjm-choice__leading", "aria-hidden": "true", children: renderLeading({
                    selected: checked,
                    color: "currentColor",
                    size: iconRecipe.sizes[selectionControlRecipe.leading.size],
                }) })) : null, _jsxs("span", { className: "hjm-choice__copy", children: [_jsx("span", { children: label }), description ? _jsx("span", { className: "hjm-choice__description", children: description }) : null] })] }));
});
/**
 * Minimal horizontal scroll that shows `option` inside `viewport` with `inset` room around it. Shared by
 * SegmentedControl and CheckboxGroup `overflow="scroll"`; rect deltas work in both reading directions.
 */
function revealInScroller(viewport, option, inset = 0) {
    const frame = viewport.getBoundingClientRect(), bounds = option.getBoundingClientRect();
    const delta = bounds.left - inset < frame.left ? bounds.left - inset - frame.left
        : bounds.right + inset > frame.right ? bounds.right + inset - frame.right : 0;
    if (delta)
        viewport.scrollBy({ left: delta, behavior: "instant" });
}
function ChoiceItems({ grid, className, children }) {
    return grid ? _jsx(Grid, { ...grid, children: children }) : _jsx("div", { className: className, children: children });
}
function CheckboxGroupInner({ items, label, accessibilityLabel, description, error, orientation = selectionGroupRecipe.defaults.orientation, grid, presentation = selectionGroupRecipe.defaults.presentation, groupedSurface, overflow = selectionGroupRecipe.overflow.default, size = selectionControlRecipe.defaults.size, name, required = false, readOnly = false, renderLeading, value: valueProp, defaultValue, onValueChange, disabled, className, layoutStyle, style, ...props }, ref) {
    const resolvedLabel = resolveControlAccessibleName(label, accessibilityLabel, "CheckboxGroup");
    if (overflow === "scroll" && (presentation !== "chips" || grid)) {
        throw new TypeError('CheckboxGroup overflow="scroll" requires presentation="chips" without grid');
    }
    if (groupedSurface !== undefined && presentation !== "grouped")
        throw new TypeError('groupedSurface requires presentation="grouped"');
    const scrollerRef = useRef(null);
    const [value, setValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue: defaultValue ?? new Set(),
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const controlled = valueProp !== undefined;
    if (controlled)
        validateCheckboxSelection(items, value);
    const reconciledValue = controlled
        ? value
        : reconcileCheckboxSelection(items, value);
    useEffect(() => {
        if (!controlled && reconciledValue !== value)
            setValue(reconciledValue);
    }, [controlled, reconciledValue, setValue, value]);
    const generatedId = useId().replaceAll(":", "");
    const descriptionId = `${generatedId}-checkbox-group-description`;
    const errorId = `${generatedId}-checkbox-group-error`;
    return (_jsxs("fieldset", { ...props, ref: ref, style: { ...style, ...layoutStyle }, className: classNames("hjm-checkbox-group", className), "data-orientation": orientation, "data-presentation": presentation, "data-grouped-surface": presentation === "grouped" ? groupedSurface ?? "card" : undefined, "data-overflow": presentation === "chips" ? overflow : undefined, onFocusCapture: (event) => {
            props.onFocusCapture?.(event);
            const option = event.target.closest(".hjm-choice");
            if (overflow === "scroll" && scrollerRef.current && option)
                revealInScroller(scrollerRef.current, option, selectionGroupRecipe.overflow.scrollInset);
        }, "data-size": size, "data-state": error ? "invalid" : disabled ? "disabled" : "idle", disabled: disabled, "aria-label": accessibilityLabel, "aria-describedby": error ? errorId : description ? descriptionId : undefined, "aria-required": required || undefined, "aria-readonly": readOnly || undefined, children: [_jsx("legend", { className: label === undefined ? "hjm-visually-hidden" : undefined, children: label ?? resolvedLabel }), description && !error ? (_jsx("div", { id: descriptionId, className: "hjm-field__description", children: description })) : null, wrapChipScroller(overflow === "scroll", scrollerRef, _jsx(ChoiceItems, { grid: grid, className: "hjm-checkbox-group__items", children: items.map((item) => {
                    const checked = reconciledValue.has(item.id);
                    return (_jsxs("label", { className: "hjm-choice", "data-kind": "checkbox", "data-state": checked ? "checked" : "unchecked", "data-disabled": item.disabled || undefined, "data-readonly": readOnly || undefined, "data-presentation": presentation, "data-size": size, children: [_jsx("input", { className: "hjm-choice__input", type: "checkbox", name: name, value: item.id, checked: checked, disabled: item.disabled, "aria-readonly": readOnly || undefined, onChange: () => {
                                    if (!readOnly) {
                                        setValue(toggleCheckboxSelection(items, reconciledValue, item.id));
                                    }
                                }, onClick: readOnly ? (event) => event.preventDefault() : undefined }), _jsx("span", { className: "hjm-choice__indicator", "aria-hidden": "true", children: _jsx(CheckGlyph, { state: checked }) }), renderLeading ? (_jsx("span", { className: "hjm-choice__leading", "aria-hidden": "true", children: renderLeading(item, {
                                    selected: checked,
                                    color: "currentColor",
                                    size: iconRecipe.sizes[selectionControlRecipe.leading.size],
                                }) })) : null, _jsxs("span", { className: "hjm-choice__copy", children: [_jsx("span", { children: item.label }), item.description ? (_jsx("span", { className: "hjm-choice__description", children: item.description })) : null] })] }, item.id));
                }) })), _jsx(FieldError, { id: errorId, error: error })] }));
}
/** The scrollport is separate from the items row so its inset keeps focus rings and chip hit slop unclipped. */
function wrapChipScroller(scroll, ref, items) {
    return scroll ? _jsx("div", { ref: ref, className: "hjm-checkbox-group__scroller", children: items }) : items;
}
export const CheckboxGroup = forwardRef(CheckboxGroupInner);
function validateItems(component, items) {
    if (items.length === 0) {
        throw new TypeError(`${component} requires at least one item`);
    }
    const values = new Set();
    for (const item of items) {
        if (item.value.trim().length === 0) {
            throw new TypeError(`${component} item value must not be empty`);
        }
        if (values.has(item.value)) {
            throw new TypeError(`Duplicate ${component} item value: ${item.value}`);
        }
        values.add(item.value);
    }
}
export const RadioGroup = forwardRef(function RadioGroup({ label, accessibilityLabel, items, value: valueProp, defaultValue = null, onValueChange, orientation = selectionGroupRecipe.defaults.orientation, grid, overflow = selectionGroupRecipe.overflow.default, presentation = selectionGroupRecipe.defaults.presentation, groupedSurface, size = selectionControlRecipe.defaults.size, description, error, name, required = false, readOnly = false, indicator = "default", selectionTone = "neutral", renderLeading, renderLabel, disabled, className, layoutStyle, style, ...props }, ref) {
    validateItems("RadioGroup", items);
    if (accessibilityLabel !== undefined &&
        accessibilityLabel.trim().length === 0)
        throw new TypeError("RadioGroup accessibilityLabel must not be empty");
    const resolvedLabel = label === undefined || label === null
        ? resolveControlAccessibleName(undefined, accessibilityLabel, "RadioGroup")
        : label;
    const descriptors = items.map((item) => ({
        id: item.value,
        label: typeof item.label === "string" ? item.label : item.value,
        ...(typeof item.description === "string"
            ? { description: item.description }
            : {}),
        ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
    const initialValueRef = useRef(null);
    if (initialValueRef.current === null) {
        initialValueRef.current = {
            value: resolveInitialRadioValue(descriptors, defaultValue, required),
        };
    }
    const generatedName = useId().replaceAll(":", "");
    const [storedValue, setValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue: initialValueRef.current.value,
        ...(onValueChange === undefined
            ? {}
            : {
                onChange: (next) => {
                    if (next !== null)
                        onValueChange(next);
                },
            }),
    });
    const controlled = valueProp !== undefined;
    if (controlled)
        validateRadioSelection(descriptors, storedValue);
    const value = controlled
        ? storedValue
        : reconcileRadioSelection(descriptors, storedValue, required);
    useEffect(() => {
        if (!controlled && value !== storedValue)
            setValue(value);
    }, [controlled, setValue, storedValue, value]);
    if (overflow === "scroll" && (grid || !["card", "chips"].includes(presentation))) {
        throw new TypeError('RadioGroup overflow="scroll" requires card or chips without grid');
    }
    if (groupedSurface !== undefined && presentation !== "grouped")
        throw new TypeError('groupedSurface requires presentation="grouped"');
    const scrollerRef = useRef(null);
    useLayoutEffect(() => {
        const scroller = scrollerRef.current;
        const option = scroller?.querySelector('[data-state="checked"]');
        if (overflow === "scroll" && scroller && option)
            revealInScroller(scroller, option, selectionGroupRecipe.overflow.scrollInset);
    }, [value, items, overflow]);
    const descriptionId = `${generatedName}-radio-description`;
    const errorId = `${generatedName}-radio-error`;
    return (_jsxs("fieldset", { ...props, ref: ref, style: { ...style, ...layoutStyle }, className: classNames("hjm-radio-group", className), "data-orientation": orientation, "data-overflow": overflow, onFocusCapture: event => {
            props.onFocusCapture?.(event);
            const option = event.target.closest(".hjm-choice");
            if (overflow === "scroll" && scrollerRef.current && option)
                revealInScroller(scrollerRef.current, option, selectionGroupRecipe.overflow.scrollInset);
        }, "data-presentation": presentation, "data-grouped-surface": presentation === "grouped" ? groupedSurface ?? "card" : undefined, "data-size": size, "data-state": error ? "invalid" : disabled ? "disabled" : "idle", disabled: disabled, "aria-label": accessibilityLabel, "aria-describedby": error ? errorId : description ? descriptionId : undefined, "aria-readonly": readOnly || undefined, children: [_jsx("legend", { className: label == null ? "hjm-visually-hidden" : undefined, children: resolvedLabel }), description && !error ? _jsx("div", { id: descriptionId, className: "hjm-field__description", children: description }) : null, wrapChipScroller(overflow === "scroll", scrollerRef, _jsx(ChoiceItems, { grid: grid, className: "hjm-radio-group__items", children: items.map((item) => {
                    const selected = item.value === value;
                    const choice = (_jsxs("label", { className: item.action ? "hjm-choice__target" : "hjm-choice", "data-kind": "radio", "data-selection-tone": selectionTone, "data-state": selected ? "checked" : "unchecked", "data-disabled": item.disabled || undefined, "data-readonly": readOnly || undefined, "data-presentation": presentation, "data-size": size, children: [_jsx("input", { className: "hjm-choice__input", type: "radio", name: name ?? generatedName, value: item.value, checked: selected, disabled: item.disabled, required: required, ...(renderLabel && typeof item.label === "string" ? { "aria-label": item.label } : {}), "aria-readonly": readOnly || undefined, onClick: readOnly ? (event) => event.preventDefault() : undefined, onChange: () => {
                                    if (!readOnly)
                                        setValue(item.value);
                                } }), indicator === "default" ? _jsx("span", { className: "hjm-choice__indicator", "aria-hidden": "true" }) : null, renderLeading ? (_jsx("span", { className: "hjm-choice__leading", "aria-hidden": "true", children: renderLeading(item, {
                                    selected,
                                    color: "currentColor",
                                    size: iconRecipe.sizes[selectionControlRecipe.leading.size],
                                }) })) : null, _jsxs("span", { className: "hjm-choice__copy", children: [_jsx("span", { children: renderLabel?.(item) ?? item.label }), item.description ? (_jsx("span", { className: "hjm-choice__description", children: item.description })) : null] })] }, item.value));
                    if (!item.action)
                        return choice;
                    // A button inside a label can activate its radio. Keep two independent targets
                    // inside one recipe-owned frame, including when the group is read-only.
                    return _jsxs("div", { className: "hjm-choice hjm-choice--with-action", "data-kind": "radio", "data-selection-tone": selectionTone, "data-state": selected ? "checked" : "unchecked", "data-disabled": item.disabled || undefined, "data-readonly": readOnly || undefined, "data-presentation": presentation, "data-size": size, children: [choice, _jsx("span", { className: "hjm-choice__action", children: _jsx(Button, { tone: "ghost", size: "small", disabled: disabled || item.disabled || item.action.disabled, "aria-label": item.action.accessibilityLabel, onClick: item.action.onAction, children: item.action.label }) })] }, item.value);
                }) })), _jsx(FieldError, { id: errorId, error: error })] }));
});
export const Switch = forwardRef(function Switch({ label, labelVisibility = "visible", description, presentation = switchRecipe.presentationDefaults.web, checked: checkedProp, defaultChecked = false, size = switchRecipe.defaults.size, onCheckedChange, disabled, type = "button", className, onClick, layoutStyle, style, ...props }, ref) {
    const labelId = useId();
    const descriptionId = useId();
    const hasDescription = description !== undefined && description !== null;
    const [checked, setChecked] = useControllableState({
        ...(checkedProp === undefined ? {} : { value: checkedProp }),
        defaultValue: defaultChecked,
        ...(onCheckedChange === undefined ? {} : { onChange: onCheckedChange }),
    });
    return (_jsxs("button", { ...props, style: { ...style, ...layoutStyle }, ref: ref, type: type, role: "switch", className: classNames("hjm-switch", className), "data-size": size, "data-presentation": presentation, "data-label-visibility": labelVisibility, "data-two-line": (hasDescription && labelVisibility === "visible") || undefined, "aria-labelledby": props["aria-labelledby"] ?? (props["aria-label"] ? undefined : labelId), "aria-describedby": [props["aria-describedby"], hasDescription ? descriptionId : undefined].filter(Boolean).join(" ") || undefined, "data-state": checked ? "checked" : "unchecked", "aria-checked": checked, disabled: disabled, onClick: (event) => {
            setChecked((current) => !current);
            onClick?.(event);
        }, children: [_jsx("span", { className: "hjm-switch__track", "aria-hidden": "true", children: _jsx("span", { className: "hjm-switch__thumb" }) }), _jsxs("span", { className: classNames("hjm-switch__copy", labelVisibility === "hidden" && "hjm-visually-hidden"), children: [_jsx("span", { id: labelId, className: classNames("hjm-switch__label", presentation === "row" && "hjm-text"), "data-font-role": presentation === "row" ? "ui" : undefined, "data-variant": presentation === "row" ? switchRecipe.rowLabelTextVariant : undefined, children: label }), hasDescription ? _jsx("span", { id: descriptionId, className: "hjm-switch__description", children: description }) : null] })] }));
});
export const SegmentedControl = forwardRef(function SegmentedControl({ label, items, value: valueProp, defaultValue, onValueChange, size = segmentedControlRecipe.defaults.size, presentation = "connected", 
// 2026-10-23 user review: filled brand selection is the default; neutral remains opt-in.
selectionTone = "brand", textEmphasis = "strong", selectionMotion: suppliedSelectionMotion, name, overflow = "wrap", actions, disabled = false, className, layoutStyle, style, ...props }, ref) {
    const designProfile = useDesignProfileDefaults();
    const selectionMotion = presentation === "text" ? "none" : suppliedSelectionMotion ?? designProfile?.interactions.selectionMotion ?? "none";
    validateItems("SegmentedControl", items);
    const descriptors = items.map((item) => ({
        id: item.value,
        label: typeof item.label === "string" ? item.label : item.value,
        ...(item.disabled === undefined ? {} : { disabled: item.disabled }),
    }));
    const initialValueRef = useRef(null);
    if (initialValueRef.current === null) {
        const initial = resolveInitialRadioValue(descriptors, defaultValue ?? null, true);
        if (initial === null) {
            throw new TypeError("SegmentedControl requires at least one enabled item");
        }
        initialValueRef.current = { value: initial };
    }
    const generatedName = useId();
    if (valueProp === null && presentation !== "pills") {
        throw new TypeError("SegmentedControl value null (no selection) is only for pills");
    }
    const [storedValue, setValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue: initialValueRef.current.value,
        ...(onValueChange === undefined ? {} : { onChange: (next) => { if (next !== null)
                onValueChange(next); } }),
    });
    const controlled = valueProp !== undefined;
    if (controlled)
        validateRadioSelection(descriptors, storedValue);
    const value = controlled
        ? storedValue
        : reconcileRadioSelection(descriptors, storedValue, true);
    if (value === null && valueProp !== null) {
        throw new TypeError("SegmentedControl requires at least one enabled item");
    }
    useEffect(() => {
        if (!controlled && value !== storedValue)
            setValue(value);
    }, [controlled, setValue, storedValue, value]);
    const trackRef = useRef(null);
    const highlightRef = useRef(null);
    const previousSelection = useRef(null);
    useLayoutEffect(() => {
        const track = trackRef.current;
        const highlight = highlightRef.current;
        if (selectionMotion !== "slide" || !track || !highlight) {
            previousSelection.current = null;
            if (track)
                delete track.dataset.highlightReady;
            return;
        }
        const selected = Array.from(track.querySelectorAll(".hjm-segmented__item")).find(item => item.dataset.state === "checked");
        // No selection (pills value null) hides the artwork instead of leaving it on the last pill.
        if (!selected) {
            previousSelection.current = null;
            delete track.dataset.highlightReady;
            return;
        }
        const place = (animate) => {
            // CSS owns reduced motion (both provider and OS); no provider import is
            // added to this small selection entry just for decorative artwork.
            highlight.dataset.moving = animate && !document.hidden ? "true" : "false";
            const inset = presentation === "pills" ? Number.parseFloat(getComputedStyle(selected, "::before").top) || 0 : 0;
            Object.assign(highlight.style, { left: `${selected.offsetLeft}px`, top: `${selected.offsetTop + inset}px`, width: `${selected.offsetWidth}px`, height: `${selected.offsetHeight - inset * 2}px`, opacity: selected.dataset.disabled === "true" ? "0.5" : "1" });
            track.dataset.highlightReady = "true";
        };
        place(previousSelection.current !== null && previousSelection.current !== value);
        previousSelection.current = value;
        let bounds = `${selected.offsetLeft}:${selected.offsetTop}:${selected.offsetWidth}:${selected.offsetHeight}`;
        const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(() => {
            const next = `${selected.offsetLeft}:${selected.offsetTop}:${selected.offsetWidth}:${selected.offsetHeight}`;
            if (next !== bounds) {
                bounds = next;
                place(false);
            }
        });
        for (const item of track.querySelectorAll(".hjm-segmented__item"))
            observer?.observe(item);
        // Fixed-width RTL pills move when the track resizes without changing their
        // own size. Observing only items leaves the selected artwork at its old x.
        observer?.observe(track);
        const visibility = () => place(false);
        document.addEventListener("visibilitychange", visibility);
        return () => { observer?.disconnect(); document.removeEventListener("visibilitychange", visibility); };
    }, [value, items, presentation, selectionMotion, disabled]);
    const revealOption = (option) => {
        if (overflow !== "scroll" || !option)
            return;
        const viewport = trackRef.current?.parentElement;
        if (viewport)
            revealInScroller(viewport, option);
    };
    useLayoutEffect(() => { revealOption(trackRef.current?.querySelector('[data-state="checked"]') ?? null); }, [value, items, overflow]);
    const group = (_jsxs("fieldset", { ...props, disabled: disabled, ref: ref, style: { ...style, ...(actions == null ? layoutStyle : { flex: 1, minInlineSize: 0 }) }, className: classNames("hjm-segmented", className), "data-overflow": overflow, onFocusCapture: event => { props.onFocusCapture?.(event); revealOption(event.target.closest(".hjm-segmented__item")); }, "data-size": size, "data-presentation": presentation, "data-selection-tone": selectionTone, "data-text-emphasis": presentation === "text" ? textEmphasis : undefined, role: presentation === "text" ? "radiogroup" : undefined, children: [_jsx("legend", { className: "hjm-visually-hidden", children: label }), _jsx("div", { className: "hjm-segmented__scroller", children: _jsxs("div", { className: "hjm-segmented__items", ref: trackRef, children: [selectionMotion === "slide" ? _jsx("span", { ref: highlightRef, className: "hjm-segmented__highlight", "aria-hidden": "true" }) : null, items.map((item) => (_jsxs("label", { className: "hjm-segmented__item", "data-state": item.value === value ? "checked" : "unchecked", "data-disabled": item.disabled || disabled || undefined, children: [_jsx("input", { type: "radio", name: name ?? generatedName, value: item.value, "aria-label": item.accessibilityLabel, checked: item.value === value, disabled: item.disabled || disabled, required: true, onChange: () => setValue(item.value) }), _jsx("span", { children: item.label })] }, item.value)))] }) })] }));
    return actions == null ? group : _jsxs("div", { className: "hjm-segmented-rail", style: layoutStyle, children: [group, actions] });
});
//# sourceMappingURL=selection.js.map