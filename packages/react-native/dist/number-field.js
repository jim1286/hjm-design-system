import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveFieldFrameState } from "@hjmds/design-contracts/recipes/base";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { commitNumberFieldInput, numberFieldRecipe, parseNumberFieldInput, resolveNumberFieldDescriptor, resolveNumberFieldInputStepperState, stepNumberFieldInput, } from "@hjmds/design-contracts/components/number-field";
import { forwardRef, useEffect, useRef, useState } from "react";
import { Pressable, Text as NativeText, TextInput, View, } from "react-native";
import { useControllableState } from "./internal/state.js";
import { logicalTextAlign, minimumTargetStyle, resolveNativeFontStyle, resolveNativeTextScaleProps, } from "./internal/styles.js";
import { useHjmNativeTheme } from "./provider.js";
import { FieldStateRing, fieldCaretProps, useFieldErrorAnnouncement, webEditorOutlineReset } from "./internal/field-frame.js";
function valueToInput(value) {
    return value === null ? "" : String(value);
}
function defaultInputMode(min, step) {
    if (min < 0)
        return "text";
    return Number.isInteger(step) ? "numeric" : "decimal";
}
/** Expo-independent exact numeric input sharing the Web range/step resolver. */
export const NumberField = forwardRef(function NumberField({ label, min, max, step, value, defaultValue = null, onValueChange, description, error, required = false, disabled = false, readOnly = false, size = "medium", decrementLabel, incrementLabel, accessibilityLabel, accessibilityHint, getValueText, inputMode, layoutStyle, onBlur, onFocus, onSubmitEditing, ...inputProps }, forwardedRef) {
    assertNoRemovedStyleProps("NumberField", inputProps, ["inputStyle", "containerStyle"]);
    const { colors, environment, palette, textScaling, tokens } = useHjmNativeTheme();
    const controlled = value !== undefined;
    const [currentValue, setCurrentValue] = useControllableState({
        ...(value === undefined ? {} : { value }),
        defaultValue,
        ...(onValueChange === undefined ? {} : { onChange: onValueChange }),
    });
    const descriptor = resolveNumberFieldDescriptor({
        value: currentValue,
        min,
        max,
        ...(step === undefined ? {} : { step }),
    });
    const recipe = numberFieldRecipe.sizes[size];
    const [draft, setDraft] = useState(() => valueToInput(currentValue));
    const [focused, setFocused] = useState(false);
    const stepper = resolveNumberFieldInputStepperState(draft, descriptor);
    const editing = focused && !disabled;
    const frameState = resolveFieldFrameState({ focused: editing, invalid: Boolean(error) });
    // numberFieldRecipe.frame (fieldFrameContract) names the same roles as fieldRecipe.states.
    const frameColor = resolveColorReference(error
        ? numberFieldRecipe.frame.invalidBorder
        : editing
            ? numberFieldRecipe.frame.focusBorder
            : numberFieldRecipe.frame.border, palette);
    const frameRadius = tokens.radius[numberFieldRecipe.frame.radius];
    // The value last reported while typing. Its echo through a controlled `value` must not rewrite the text being
    // typed ("1.0" would become "1", "12." would lose its point).
    const typedValue = useRef(undefined);
    useEffect(() => {
        if (typedValue.current !== undefined && Object.is(typedValue.current, currentValue))
            return;
        typedValue.current = undefined;
        setDraft(valueToInput(currentValue));
    }, [currentValue]);
    // A value reported while typing that the owner did not keep (it clamped or rejected it) and that left `value` where
    // it was: the effect above does not run, so the typed text would stay on screen beside a value it no longer is
    // (DurationField at its 3시간 cap showed "59" seconds while holding 0, 2026-12-10 Utilverse QA). The owner's state
    // update is batched with the keystroke, so after that render a mismatch means it kept another value.
    useEffect(() => {
        if (typedValue.current === undefined || Object.is(typedValue.current, currentValue))
            return;
        typedValue.current = undefined;
        setDraft(valueToInput(currentValue));
    });
    // Typed text that is already a valid value (in range, on the step grid, or empty) is reported as it is typed; text
    // that blur would clamp or snap waits for blur. Inside a form whose taps keep the keyboard
    // (keyboardShouldPersistTaps, as in every HJM ScreenLayout and Sheet) pressing a button does not blur the field, so
    // a submit button gated or read on the value saw the value from before the typing (2026-12-08 Utilverse: 기록하기
    // stayed disabled after 12000 until the field lost focus). On Web the press blurs the field first.
    const typeDraft = (text) => {
        setDraft(text);
        if (disabled || readOnly)
            return;
        const parsed = parseNumberFieldInput(text);
        if (parsed === undefined)
            return;
        const committed = commitNumberFieldInput(text, descriptor);
        // Past a bound that more typing can only move further from (above a non-negative max, below a non-positive min),
        // the field settles on that bound at once, text included. Waiting for blur let a sheet's save, pressed with the
        // keyboard up, store the value from before the typing (999999999990 saved as 0, 2026-12-09 Utilverse QA; user
        // decision: clamp at once). Text below min (or above a negative max) can still reach the range, so it waits.
        if (typeof parsed === "number" && typeof committed === "number" && ((parsed > max && max >= 0) || (parsed < min && min <= 0))) {
            typedValue.current = committed;
            setDraft(valueToInput(committed));
            if (!Object.is(committed, currentValue))
                setCurrentValue(committed);
            return;
        }
        if (!Object.is(committed, parsed))
            return;
        typedValue.current = parsed;
        if (!Object.is(parsed, currentValue))
            setCurrentValue(parsed);
    };
    const restoreOrDisplay = (next) => {
        setDraft(valueToInput(controlled ? currentValue : next));
    };
    const commitDraft = () => {
        typedValue.current = undefined;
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
    };
    const unavailable = disabled || readOnly;
    const visibleLabel = `${label}${required ? " *" : ""}`;
    const hint = accessibilityHint ?? error ?? description;
    useFieldErrorAnnouncement(error);
    const parsedDraft = parseNumberFieldInput(draft);
    const announcedValue = typeof parsedDraft === "number" && parsedDraft >= min && parsedDraft <= max
        ? parsedDraft
        : currentValue;
    // Without `text`, UIKit turns min/max/now into a percentage of the range and
    // announced "20%" for a quantity of 2 (2026-09-30 audit). A number field's
    // value is the number itself, so fall back to the same string the field shows.
    const valueText = announcedValue === null
        ? undefined
        : getValueText?.(announcedValue) ?? (parsedDraft === announcedValue ? draft.trim() : valueToInput(announcedValue));
    const accessibilityValue = {
        min,
        max,
        ...(announcedValue === null ? {} : { now: announcedValue }),
        ...(valueText === undefined ? {} : { text: valueText }),
    };
    const actionProps = unavailable
        ? {}
        : {
            accessibilityActions: [
                { name: "increment", label: incrementLabel },
                { name: "decrement", label: decrementLabel },
            ],
            onAccessibilityAction: (event) => {
                if (event.nativeEvent.actionName === "increment")
                    stepValue("increment");
                if (event.nativeEvent.actionName === "decrement")
                    stepValue("decrement");
            },
        };
    const scaledText = (style, allowFontScaling) => resolveNativeTextScaleProps(textScaling, [resolveNativeFontStyle(tokens.fontFamily.ui), style], allowFontScaling);
    return (_jsxs(View, { style: [{ gap: numberFieldRecipe.support.gap }, layoutStyle], children: [_jsx(NativeText, { ...scaledText([
                    tokens.typography[numberFieldRecipe.support.label.textVariant],
                    {
                        color: colors.textBody,
                        fontWeight: numberFieldRecipe.support.label.fontWeight,
                        // fieldRecipe.disabledScope: the label fades with the control (it stayed at full
                        // contrast before 2026-10-06, while Web faded it); support text does not.
                        opacity: disabled ? numberFieldRecipe.states.disabledOpacity : 1,
                        textAlign: logicalTextAlign(environment.direction),
                    },
                ]), children: visibleLabel }), _jsxs(View, { style: { opacity: disabled ? numberFieldRecipe.states.disabledOpacity : 1 }, children: [_jsxs(View, { style: {
                            alignItems: "center",
                            backgroundColor: colors.bg,
                            // The recipe's field frame (control border), as TextField and Web; idle drew the lighter divider color
                            // (2026-10-17 review).
                            borderColor: frameColor,
                            borderRadius: frameRadius,
                            borderWidth: numberFieldRecipe.frame.borderWidth,
                            direction: environment.direction,
                            flexDirection: "row",
                            minHeight: recipe.minHeight,
                            overflow: "hidden",
                        }, children: [_jsx(Pressable, { accessibilityLabel: decrementLabel, accessibilityRole: "button", accessibilityState: { disabled: unavailable || stepper.decrementDisabled }, disabled: unavailable || stepper.decrementDisabled, onPress: () => stepValue("decrement"), style: ({ pressed }) => [
                                    minimumTargetStyle,
                                    {
                                        alignItems: "center",
                                        alignSelf: "stretch",
                                        backgroundColor: pressed ? colors.bg : "transparent",
                                        borderEndColor: colors.border,
                                        borderEndWidth: 1,
                                        justifyContent: "center",
                                        opacity: unavailable || stepper.decrementDisabled ? 0.5 : 1,
                                        width: recipe.stepperDiameter,
                                    },
                                ], children: _jsx(NativeText, { ...scaledText([
                                        tokens.typography.title,
                                        { color: colors.textMuted, textAlign: "center" },
                                    ]), accessible: false, children: "\u2212" }) }), _jsx(TextInput, { keyboardAppearance: environment.theme, ...fieldCaretProps(colors), ...inputProps, ...actionProps, ...scaledText([
                                    {
                                        color: colors.text,
                                        flex: 1,
                                        fontSize: tokens.typography[recipe.textVariant].fontSize,
                                        fontWeight: tokens.typography[recipe.textVariant].fontWeight,
                                        fontVariant: ["tabular-nums"],
                                        lineHeight: tokens.typography[recipe.textVariant].lineHeight,
                                        minHeight: recipe.minHeight,
                                        paddingHorizontal: recipe.paddingHorizontal,
                                        paddingVertical: 0,
                                        textAlign: "center",
                                        ...webEditorOutlineReset,
                                    },
                                ], inputProps.allowFontScaling), ref: forwardedRef, accessibilityHint: hint, accessibilityLabel: accessibilityLabel ?? visibleLabel, accessibilityRole: "text", accessibilityState: { disabled }, accessibilityValue: accessibilityValue, editable: !disabled, readOnly: readOnly, inputMode: inputMode ?? defaultInputMode(min, descriptor.step), multiline: false, onChangeText: typeDraft, onFocus: (event) => {
                                    setFocused(true);
                                    onFocus?.(event);
                                }, onBlur: (event) => {
                                    setFocused(false);
                                    commitDraft();
                                    onBlur?.(event);
                                }, onSubmitEditing: (event) => {
                                    commitDraft();
                                    onSubmitEditing?.(event);
                                }, placeholderTextColor: colors.textWeak, value: draft }), _jsx(Pressable, { accessibilityLabel: incrementLabel, accessibilityRole: "button", accessibilityState: { disabled: unavailable || stepper.incrementDisabled }, disabled: unavailable || stepper.incrementDisabled, onPress: () => stepValue("increment"), style: ({ pressed }) => [
                                    minimumTargetStyle,
                                    {
                                        alignItems: "center",
                                        alignSelf: "stretch",
                                        backgroundColor: pressed ? colors.bg : "transparent",
                                        borderStartColor: colors.border,
                                        borderStartWidth: 1,
                                        justifyContent: "center",
                                        opacity: unavailable || stepper.incrementDisabled ? 0.5 : 1,
                                        width: recipe.stepperDiameter,
                                    },
                                ], children: _jsx(NativeText, { ...scaledText([
                                        tokens.typography.title,
                                        { color: colors.textMuted, textAlign: "center" },
                                    ]), accessible: false, children: "+" }) })] }), _jsx(FieldStateRing, { color: frameColor, state: frameState, restWidth: numberFieldRecipe.frame.borderWidth, radius: frameRadius, offset: 0 })] }), error ? (_jsx(NativeText, { ...scaledText([
                    tokens.typography.caption,
                    { color: colors.danger, textAlign: logicalTextAlign(environment.direction) },
                ]), accessibilityLiveRegion: "assertive", children: error })) : description ? (_jsx(NativeText, { ...scaledText([
                    tokens.typography.caption,
                    { color: colors.textMuted, textAlign: logicalTextAlign(environment.direction) },
                ]), children: description })) : null] }));
});
//# sourceMappingURL=number-field.js.map