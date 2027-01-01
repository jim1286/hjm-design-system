"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { isDropDownChord, isTextChord } from "./internal/key-chord.js";
import { useActiveRowInView } from "./internal/reveal-in-scroller.js";
import { fieldGlyphSize } from "./internal/field-end.js";
import { exitingProps, useOverlayMotion, useRetained } from "./internal/overlay-origin-motion.js";
import { useOptionalHjmTheme } from "./provider.js";
import { layer } from "@hjmds/design-contracts/foundations";
import { comboboxRecipe, selectRecipe, menuRecipe, } from "@hjmds/design-contracts/recipes";
import { resolveComboboxInputSync, } from "@hjmds/design-contracts/components/collection";
import { formRecipe, } from "@hjmds/design-contracts/components/form";
import { forwardRef, useCallback, useEffect, useId, useMemo, useRef, useState, } from "react";
import { Field } from "./forms.js";
import { FieldInsideStack, fieldInsideClass, isVisibleFieldLabel, ownsPress, pressFieldFrame } from "./internal/field-inside.js";
import { FieldLabelPlacementContext } from "./internal/slot-contexts.js";
import { classNames, composeRefs, useControllableState } from "./internal.js";
import { AnchoredPortal, useAnchoredPopup } from "./portal.js";
import { ChevronDown } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { ChosenMark } from "./internal/chosen-mark.js";
function useControlId(id, prefix) {
    const generated = useId().replaceAll(":", "");
    return id ?? `hjm-${prefix}-${generated}`;
}
function validateOptions(options, component) {
    const values = new Set();
    for (const option of options) {
        if (option.value.trim().length === 0) {
            throw new TypeError(`${component} option value must not be empty`);
        }
        if (option.label.trim().length === 0) {
            throw new TypeError(`${component} option label must not be empty`);
        }
        if (values.has(option.value)) {
            throw new TypeError(`Duplicate ${component} option value: ${option.value}`);
        }
        values.add(option.value);
    }
}
/** The label line of the frame opens the list as the select under it does; a browser that refuses leaves it focused. */
function openNativeSelect(select) {
    if (!select || select.disabled)
        return;
    try {
        select.showPicker?.();
    }
    catch { /* Without a user activation or in a cross-origin frame showPicker throws. */ }
}
/** A native select keeps browser keyboard, form, autofill, and mobile picker behavior. */
export const NativeSelect = forwardRef(function NativeSelect({ id, label, description, error, options, placeholder, value: valueProp, defaultValue = "", onValueChange, size = selectRecipe.defaults.size, density = selectRecipe.defaults.density, fieldClassName, className, layoutStyle, disabled = false, required = false, ...props }, ref) {
    if (options.length === 0)
        throw new TypeError("Select requires at least one option");
    validateOptions(options, "Select");
    const controlId = useControlId(id, "select");
    const [storedValue, setValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const initialized = useRef(false);
    const available = storedValue === "" || options.some(option => option.value === storedValue && !option.disabled);
    if ((!initialized.current || valueProp !== undefined) && !available) {
        throw new RangeError(`Select value must identify an enabled option: ${storedValue}`);
    }
    initialized.current = true;
    // Defaults are validated once. Later list changes must reconcile an internal
    // selection instead of crashing a form while its options are being refreshed.
    const value = valueProp === undefined && !available
        ? placeholder !== undefined ? "" : options.find(option => !option.disabled)?.value ?? ""
        : storedValue;
    useEffect(() => {
        if (valueProp === undefined && value !== storedValue)
            setValue(value);
    }, [storedValue, value, valueProp, setValue]);
    const labelInside = isVisibleFieldLabel(label);
    return (_jsx(FieldLabelPlacementContext.Provider, { value: labelInside ? "inside" : "above", children: _jsx(Field, { controlId: controlId, label: label, description: description, error: error, required: required, disabled: disabled, className: classNames("hjm-select", fieldClassName), ...(layoutStyle === undefined ? {} : { layoutStyle }), "data-size": size, "data-density": density, children: (controlProps) => {
                const editor = (_jsxs("select", { ...props, ...controlProps, ref: ref, value: value, className: classNames("hjm-field__input hjm-select__native", className), onChange: (event) => setValue(event.target.value), children: [placeholder !== undefined ? (_jsx("option", { value: "", disabled: required, children: placeholder })) : null, options.map((option) => (_jsx("option", { value: option.value, disabled: option.disabled, children: option.label }, option.value)))] }));
                return (_jsxs("div", { className: classNames("hjm-field__control hjm-select__control", labelInside && fieldInsideClass), ...(labelInside ? {
                        onMouseDown: pressFieldFrame,
                        onClick: (event) => { if (!ownsPress(event))
                            openNativeSelect(event.currentTarget.querySelector("select")); },
                    } : {}), children: [labelInside ? _jsx(FieldInsideStack, { label: label, required: required, htmlFor: controlId, children: editor }) : editor, _jsx("span", { className: "hjm-select__indicator", "aria-hidden": "true", children: _jsx(LucideGlyph, { node: ChevronDown, size: fieldGlyphSize }) })] }));
            } }) }));
});
function nextEnabled(items, current, direction) {
    if (items.length === 0)
        return -1;
    for (let offset = 1; offset <= items.length; offset += 1) {
        // With nothing active yet, ↑ enters at the last item: one before the first, not before "none".
        const from = current < 0 && direction === -1 ? 0 : current;
        const candidate = (from + direction * offset + items.length) % items.length;
        if (!items[candidate]?.disabled)
            return candidate;
    }
    return -1;
}
export const Combobox = forwardRef(function Combobox({ id, name, label, description, error, items, value: valueProp, defaultValue = "", onValueChange, inputValue: inputValueProp, defaultInputValue, onInputValueChange, open: openProp, defaultOpen = false, onOpenChange, emptyMessage, loading = false, loadingMessage, selectionRequiredMessage, openOnFocus = true, size = comboboxRecipe.defaults.size, density = comboboxRecipe.defaults.density, align = "start", fieldClassName, portalContainer, className, layoutStyle, disabled = false, readOnly = false, required = false, autoComplete = "off", onFocus, onBlur, onKeyDown, onCompositionStart, onCompositionEnd, ...props }, forwardedRef) {
    // No minimum: a search that found nothing and a list still loading are both ordinary states here.
    validateOptions(items, "Combobox");
    const controlId = useControlId(id, "combobox");
    const listboxId = `${controlId}-listbox`;
    const rootRef = useRef(null);
    const inputRef = useRef(null);
    // The list belongs to the whole field: anchored to the text inside, it was inset and narrower by the padding and arrow.
    const controlRef = useRef(null);
    const suppressFocusOpenRef = useRef(false);
    const listboxRef = useRef(null);
    const [listboxNode, setListboxNode] = useState(null);
    const popupPosition = useAnchoredPopup(controlRef, listboxNode, {
        align,
        // comboboxRecipe.popover (= selectRecipe.popover), same correction as Select (2026-10-06).
        gap: comboboxRecipe.popover.sideOffset,
        viewportPadding: comboboxRecipe.popover.collisionPadding,
        matchAnchorWidth: true,
        zIndex: layer.dropdown,
    });
    const [selectedValue, setSelectedValue] = useControllableState({
        ...(valueProp === undefined ? {} : { value: valueProp }),
        defaultValue,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const selectedItem = items.find((item) => item.value === selectedValue);
    const committedKey = selectedValue === "" ? null : selectedValue;
    const [inputSync, setInputSync] = useState(() => ({
        key: committedKey,
        label: selectedItem && !selectedItem.disabled ? selectedItem.label : null,
        pending: false,
    }));
    // The choice itself, because the list may drop the option in the same update that commits its value.
    const [chosen, setChosen] = useState(null);
    // A refreshed list may drop the option that was chosen from an earlier one. The value stands with the label it had.
    const knownLabel = inputSync.key === committedKey
        ? inputSync.label
        : chosen?.value === committedKey ? chosen?.label ?? null : null;
    // An empty or loading list cannot tell whether a saved value exists, so only a loaded one rejects it.
    if (committedKey !== null && knownLabel === null && !loading && items.length > 0 &&
        (!selectedItem || selectedItem.disabled)) {
        throw new RangeError(`Combobox value must identify an enabled option: ${selectedValue}`);
    }
    if (required && selectionRequiredMessage.trim().length === 0) {
        throw new TypeError("Combobox selectionRequiredMessage must not be empty");
    }
    const [innerQuery, setInnerQuery] = useState(defaultInputValue ?? selectedItem?.label ?? "");
    const query = inputValueProp ?? innerQuery;
    const setQuery = (next) => {
        setInnerQuery(next);
        if (next !== query)
            onInputValueChange?.(next);
    };
    const [typed, setTyped] = useState(false);
    const [composing, setComposing] = useState(false);
    const synced = resolveComboboxInputSync(inputSync, { key: committedKey, label: selectedItem?.label ?? knownLabel }, { value: query, typed, editing: composing });
    if (synced.sync !== inputSync) {
        setInputSync(synced.sync);
        // The owner made this change, so it is not reported back as input; a controlled inputValue stays the owner's.
        if (synced.value !== query)
            setInnerQuery(synced.value);
        if (synced.typed !== typed)
            setTyped(synced.typed);
    }
    const [open, setOpenState] = useControllableState({
        ...(openProp === undefined ? {} : { value: openProp }),
        defaultValue: defaultOpen,
    });
    const theme = useOptionalHjmTheme();
    const { visible, setNode: setMotionNode } = useOverlayMotion(open, {
        kind: "menu", reduced: theme?.environment.reducedMotion, ready: popupPosition.style.visibility === "visible",
    });
    const setListboxRef = useCallback((node) => {
        listboxRef.current = node;
        setListboxNode(node);
        setMotionNode(node);
    }, [setMotionNode]);
    const [activeIndex, setActiveIndex] = useState(-1);
    useEffect(() => {
        inputRef.current?.setCustomValidity(required && selectedValue === "" ? selectionRequiredMessage : "");
    }, [required, selectedValue, selectionRequiredMessage]);
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const filteredItems = useMemo(() => items.filter((item) => {
        if (normalizedQuery.length === 0)
            return true;
        const searchable = [item.label, ...(item.keywords ?? [])]
            .join(" ")
            .toLocaleLowerCase();
        return searchable.includes(normalizedQuery);
    }), [items, normalizedQuery]);
    // Choosing writes the label into the query; the leaving list keeps the results that were chosen from.
    const shownItems = useRetained(open, filteredItems);
    const setOpen = (next, reason) => {
        if (next === open)
            return;
        setOpenState(next);
        onOpenChange?.(next, reason);
        if (!next)
            setActiveIndex(-1);
    };
    const firstEnabled = () => filteredItems.findIndex((item) => !item.disabled);
    const lastEnabled = () => {
        for (let index = filteredItems.length - 1; index >= 0; index -= 1) {
            if (!filteredItems[index]?.disabled)
                return index;
        }
        return -1;
    };
    const selectItem = (item) => {
        if (item.disabled || disabled || readOnly || loading)
            return;
        setChosen(item);
        setSelectedValue(item.value);
        setQuery(item.label);
        setTyped(false);
        setOpen(false, "selection");
        queueMicrotask(() => {
            const input = inputRef.current;
            if (!input || document.activeElement === input)
                return;
            suppressFocusOpenRef.current = true;
            input.focus();
            queueMicrotask(() => {
                suppressFocusOpenRef.current = false;
            });
        });
    };
    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || disabled || readOnly || event.nativeEvent.isComposing || event.keyCode === 229)
            return;
        const moves = event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End";
        // The caret and the selection of the typed text stay with the field.
        if (moves && isTextChord(event) && !isDropDownChord(event))
            return;
        if (loading && (event.key === "Home" || event.key === "End" ? open : moves || event.key === "Enter")) {
            event.preventDefault();
            return;
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
                setOpen(true, "keyboard");
                setActiveIndex(event.key === "ArrowDown" ? firstEnabled() : lastEnabled());
                return;
            }
            setActiveIndex((current) => nextEnabled(filteredItems, current, event.key === "ArrowDown" ? 1 : -1));
            followKey();
        }
        else if (open && event.key === "Home") {
            event.preventDefault();
            setActiveIndex(firstEnabled());
            followKey();
        }
        else if (open && event.key === "End") {
            event.preventDefault();
            setActiveIndex(lastEnabled());
            followKey();
        }
        else if (open && event.key === "Enter" && activeIndex >= 0) {
            event.preventDefault();
            const item = filteredItems[activeIndex];
            if (item)
                selectItem(item);
        }
        else if (open && event.key === "Escape") {
            event.preventDefault();
            setOpen(false, "escape");
        }
        else if (open && event.key === "Tab") {
            setOpen(false, "blur");
        }
    };
    const activeItem = activeIndex >= 0 ? filteredItems[activeIndex] : undefined;
    const { pointedAt, followKey } = useActiveRowInView(open && activeItem ? `${controlId}-option-${activeIndex}` : undefined, popupPosition.style.visibility === "visible", loading);
    const labelInside = isVisibleFieldLabel(label);
    return (_jsx(FieldLabelPlacementContext.Provider, { value: labelInside ? "inside" : "above", children: _jsx(Field, { controlId: controlId, label: label, description: description, error: error, required: required, disabled: disabled, className: classNames("hjm-combobox", fieldClassName), ...(layoutStyle === undefined ? {} : { layoutStyle }), "data-size": size, "data-density": density, "data-state": disabled ? "disabled" : open ? "open" : "closed", children: (controlProps) => {
                const editor = (_jsx("input", { ...props, ...controlProps, ref: composeRefs(forwardedRef, inputRef), className: classNames("hjm-field__input hjm-combobox__input", className), value: query, readOnly: readOnly, role: "combobox", autoComplete: autoComplete, "aria-autocomplete": "list", "aria-controls": listboxId, "aria-expanded": open, "aria-activedescendant": open && activeItem ? `${controlId}-option-${activeIndex}` : undefined, onFocus: (event) => {
                        onFocus?.(event);
                        if (!event.defaultPrevented &&
                            !disabled && !readOnly && openOnFocus &&
                            !suppressFocusOpenRef.current)
                            setOpen(true, "focus");
                    }, onBlur: (event) => {
                        onBlur?.(event);
                        setTyped(false);
                    }, onCompositionStart: (event) => {
                        onCompositionStart?.(event);
                        setComposing(true);
                    }, onCompositionEnd: (event) => {
                        onCompositionEnd?.(event);
                        setComposing(false);
                    }, onChange: (event) => {
                        if (disabled || readOnly)
                            return;
                        // New results are read from the top. Choosing also writes the query, but its list is leaving as it stands.
                        if (listboxRef.current)
                            listboxRef.current.scrollTop = 0;
                        setQuery(event.target.value);
                        setTyped(true);
                        setSelectedValue("");
                        setOpen(true, "input");
                        setActiveIndex(-1);
                    }, onKeyDown: handleKeyDown }));
                return (_jsxs("div", { ref: rootRef, className: "hjm-combobox__anchor", onBlur: (event) => {
                        if (!event.currentTarget.contains(event.relatedTarget) &&
                            !listboxRef.current?.contains(event.relatedTarget))
                            setOpen(false, "blur");
                    }, children: [_jsxs("div", { ref: controlRef, className: classNames("hjm-field__control hjm-combobox__control", labelInside && fieldInsideClass), ...(labelInside ? { onMouseDown: pressFieldFrame } : {}), children: [labelInside ? _jsx(FieldInsideStack, { label: label, required: required, htmlFor: controlId, children: editor }) : editor, loading ? _jsx("span", { className: "hjm-combobox__spinner", "aria-hidden": "true" }) : null, _jsx("span", { className: "hjm-select__indicator", "aria-hidden": "true", children: _jsx(LucideGlyph, { node: ChevronDown, size: fieldGlyphSize }) })] }), name ? _jsx("input", { type: "hidden", name: name, value: selectedValue }) : null, visible ? (_jsx(AnchoredPortal, { anchorRef: controlRef, ssrFallback: "inline", ...(portalContainer === undefined ? {} : { container: portalContainer }), children: _jsx("div", { ref: setListboxRef, id: listboxId, role: "listbox", ...exitingProps(open), className: "hjm-combobox__listbox", "data-density": density, "aria-label": typeof label === "string" ? label : undefined, "aria-busy": loading || undefined, "data-placement": popupPosition.placement, "data-align": popupPosition.align, style: { ...popupPosition.style, "--hjm-anchored-row-height": `${menuRecipe.presentations.anchored.rowHeight}px` }, children: loading ? (_jsx("div", { className: "hjm-combobox__message", role: "status", children: _jsx("span", { className: "hjm-visually-hidden", children: loadingMessage }) })) : shownItems.length === 0 ? (_jsx("div", { className: "hjm-combobox__message", children: emptyMessage })) : (shownItems.map((item, index) => (_jsxs("div", { id: `${controlId}-option-${index}`, role: "option", "aria-selected": item.value === selectedValue, "aria-disabled": item.disabled || undefined, 
                                    // Shared selection treatments (selectionTreatmentContract): the committed value is the trailing
                                    // check only; the keyboard/pointer candidate (`data-active`) draws the brand inset ring.
                                    className: "hjm-combobox__option hjm-selection-row", "data-active": (!item.disabled && index === activeIndex) || undefined, "data-state": item.disabled
                                        ? "disabled"
                                        : index === activeIndex
                                            ? "active"
                                            : item.value === selectedValue
                                                ? "selected"
                                                : "idle", onMouseDown: (event) => event.preventDefault(), onMouseMove: (event) => { if (!item.disabled && pointedAt(event, `${controlId}-option-${index}`))
                                        setActiveIndex(index); }, onClick: () => selectItem(item), children: [_jsx("span", { className: "hjm-combobox__option-label", children: item.label }), _jsx(ChosenMark, { selected: item.value === selectedValue })] }, item.value)))) }) })) : null] }));
            } }) }));
});
export const Form = forwardRef(function Form({ onSubmit, busy = false, formError, actions, density = formRecipe.defaults.density, className, children, layoutStyle, ...props }, ref) {
    const [submitting, setSubmitting] = useState(false);
    const submittingRef = useRef(false);
    const effectiveBusy = busy || submitting;
    const handleSubmit = (event) => {
        event.preventDefault();
        if (effectiveBusy || submittingRef.current)
            return;
        let result;
        try {
            result = onSubmit(event);
        }
        catch (error) {
            throw error;
        }
        if (result && typeof result.then === "function") {
            submittingRef.current = true;
            setSubmitting(true);
            void Promise.resolve(result)
                .catch(() => undefined)
                .finally(() => {
                submittingRef.current = false;
                setSubmitting(false);
            });
        }
    };
    return (_jsx("form", { ...props, style: { ...props.style, ...layoutStyle }, ref: ref, className: classNames("hjm-form", className), "data-density": density, "data-state": effectiveBusy ? "busy" : formError ? "error" : "idle", "aria-busy": effectiveBusy || undefined, onSubmit: handleSubmit, children: _jsxs("fieldset", { className: "hjm-form__fieldset", disabled: effectiveBusy, children: [_jsx("div", { className: "hjm-form__fields", children: children }), formError ? (_jsx("div", { className: "hjm-form__error", role: "alert", children: formError })) : null, actions ? _jsx("div", { className: "hjm-form__actions", children: actions }) : null] }) }));
});
//# sourceMappingURL=advanced-forms.js.map