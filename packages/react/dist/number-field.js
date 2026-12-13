"use client";
import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { commitNumberFieldInput, numberFieldRecipe, parseNumberFieldInput, resolveNumberFieldDescriptor, resolveNumberFieldInputStepperState, stepNumberFieldInput, } from "@hjmds/design-contracts/components/number-field";
import { forwardRef, useEffect, useId, useRef, useState, } from "react";
import { classNames, composeRefs, isAriaInvalid, useControllableState } from "./internal.js";
import { FieldError } from "./internal/field-error.js";
import { Minus, Plus } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";
function valueToInput(value) {
    return value === null ? "" : String(value);
}
function defaultInputMode(min, step) {
    if (min < 0)
        return "text";
    return Number.isInteger(step) ? "numeric" : "decimal";
}
/**
 * Exact numeric entry with a nullable draft and explicit single-step actions.
 * Typing commits on blur; steppers and ArrowUp/ArrowDown commit immediately.
 */
export const NumberField = forwardRef(function NumberField({ id, label, min, max, step, value, defaultValue = null, onValueChange, description, error, required = false, disabled = false, readOnly = false, size = "medium", decrementLabel, incrementLabel, getValueText, className, inputClassName, layoutStyle, inputMode, onBlur, onFocus, onKeyDown, "aria-describedby": ariaDescribedBy, "aria-invalid": ariaInvalid, ...inputProps }, forwardedRef) {
    const generatedId = useId();
    const controlId = id ?? `hjm-number-${generatedId.replaceAll(":", "")}`;
    const descriptionId = `${controlId}-description`;
    const errorId = `${controlId}-error`;
    const inputRef = useRef(null);
    const controlled = value !== undefined;
    const controlledAtMount = useRef(controlled);
    if (controlledAtMount.current !== controlled) {
        throw new Error("HJM components cannot switch between controlled and uncontrolled state");
    }
    const [currentValue, setCurrentValue] = useControllableState({
        ...(controlled ? { value } : {}),
        defaultValue,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const descriptor = resolveNumberFieldDescriptor({
        value: currentValue,
        min,
        max,
        ...(step === undefined ? {} : { step }),
    });
    const [draft, setDraft] = useState(() => valueToInput(currentValue));
    const [focused, setFocused] = useState(false);
    const stepper = resolveNumberFieldInputStepperState(draft, descriptor);
    useEffect(() => {
        setDraft(valueToInput(currentValue));
    }, [currentValue]);
    const restoreOrDisplay = (next) => {
        setDraft(valueToInput(controlled ? currentValue : next));
    };
    // Same rule as Native (2026-12-09 user decision): text past a bound that more typing only moves further from
    // settles on that bound at once; everything else waits for blur or Enter.
    const typeDraft = (text) => {
        setDraft(text);
        if (disabled || readOnly)
            return;
        const parsed = parseNumberFieldInput(text);
        if (typeof parsed !== "number" || !((parsed > max && max >= 0) || (parsed < min && min <= 0)))
            return;
        const next = commitNumberFieldInput(text, descriptor);
        if (typeof next !== "number")
            return;
        setDraft(valueToInput(next));
        if (!Object.is(next, currentValue))
            setCurrentValue(next);
    };
    const commitDraft = () => {
        if (disabled || readOnly)
            return;
        const next = commitNumberFieldInput(draft, descriptor);
        if (next === undefined) {
            setDraft(valueToInput(currentValue));
            return;
        }
        if (!Object.is(next, currentValue))
            setCurrentValue(next);
        restoreOrDisplay(next);
    };
    const stepValue = (direction) => {
        if (disabled || readOnly)
            return;
        const next = stepNumberFieldInput(draft, descriptor, direction);
        if (!Object.is(next, currentValue))
            setCurrentValue(next);
        restoreOrDisplay(next);
        inputRef.current?.focus({ preventScroll: true });
    };
    const handleFocus = (event) => {
        setFocused(true);
        onFocus?.(event);
    };
    const handleBlur = (event) => {
        setFocused(false);
        commitDraft();
        onBlur?.(event);
    };
    const handleKeyDown = (event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented || disabled || readOnly || event.nativeEvent.isComposing || event.keyCode === 229)
            return;
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            stepValue(event.key === "ArrowUp" ? "increment" : "decrement");
        }
        else if (event.key === "Enter") {
            commitDraft();
        }
    };
    const unavailable = disabled || readOnly;
    const hasInvalidState = Boolean(error) || isAriaInvalid(ariaInvalid);
    const state = disabled
        ? "disabled"
        : hasInvalidState
            ? "invalid"
            : focused
                ? "focused"
                : "idle";
    const describedBy = [
        ariaDescribedBy,
        error ? errorId : description ? descriptionId : undefined,
    ].filter(Boolean).join(" ") || undefined;
    const parsedDraft = parseNumberFieldInput(draft);
    const announcedValue = typeof parsedDraft === "number" && parsedDraft >= min && parsedDraft <= max
        ? parsedDraft
        : currentValue;
    const valueText = announcedValue === null ? undefined : getValueText?.(announcedValue);
    return (_jsxs("div", { className: classNames("hjm-field", "hjm-number-field", className), 
        // fieldRecipe.disabledScope fades label and control; the amount is this component's
        // recipe (numberFieldRecipe.states), as on Native — the frame default is fieldRecipe's.
        style: disabled
            ? { ...layoutStyle, "--hjm-field-disabled-opacity": numberFieldRecipe.states.disabledOpacity }
            : layoutStyle, "data-availability": disabled ? "disabled" : readOnly ? "readOnly" : "enabled", "data-size": size, "data-state": state, "data-invalid": hasInvalidState || undefined, "data-value": currentValue === null ? "empty" : "filled", children: [_jsxs("label", { className: "hjm-field__label", htmlFor: controlId, children: [label, required ? _jsx("span", { "aria-hidden": "true", children: " *" }) : null] }), _jsxs("div", { className: "hjm-field__control hjm-number-field__control", children: [_jsx("button", { type: "button", "aria-controls": controlId, "aria-label": decrementLabel, className: "hjm-number-field__stepper", "data-direction": "decrement", disabled: unavailable || stepper.decrementDisabled, onClick: () => stepValue("decrement"), onMouseDown: (event) => event.preventDefault(), tabIndex: -1, children: _jsx(LucideGlyph, { node: Minus }) }), _jsx("input", { ...inputProps, ref: composeRefs(inputRef, forwardedRef), id: controlId, type: "text", role: "spinbutton", className: classNames("hjm-field__input", "hjm-number-field__input", inputClassName), value: draft, inputMode: inputMode ?? defaultInputMode(min, descriptor.step), required: required, disabled: disabled, readOnly: readOnly, "aria-invalid": error ? true : ariaInvalid, "aria-describedby": describedBy, ...(error ? { "aria-errormessage": errorId } : {}), "aria-valuemin": min, "aria-valuemax": max, ...(announcedValue === null ? {} : { "aria-valuenow": announcedValue }), ...(valueText === undefined ? {} : { "aria-valuetext": valueText }), onChange: (event) => typeDraft(event.currentTarget.value), onFocus: handleFocus, onBlur: handleBlur, onKeyDown: handleKeyDown }), _jsx("button", { type: "button", "aria-controls": controlId, "aria-label": incrementLabel, className: "hjm-number-field__stepper", "data-direction": "increment", disabled: unavailable || stepper.incrementDisabled, onClick: () => stepValue("increment"), onMouseDown: (event) => event.preventDefault(), tabIndex: -1, children: _jsx(LucideGlyph, { node: Plus }) })] }), description && !error ? (_jsx("div", { id: descriptionId, className: "hjm-field__description", children: description })) : null, _jsx(FieldError, { id: errorId, error: error })] }));
});
//# sourceMappingURL=number-field.js.map