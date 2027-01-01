import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { resolveColorReference } from "@hjmds/design-contracts/color-references";
import { glyph } from "@hjmds/design-contracts/foundations";
import { fieldRecipe } from "@hjmds/design-contracts/recipes/base";
import { assertNoRemovedStyleProps } from "./internal/diagnostics.js";
import { commitNumberFieldInput, editGroupedNumberFieldText, groupNumberFieldDraft, isNumberFieldEditRefused, numberFieldRecipe, parseNumberFieldInput, resolveNumberFieldDescriptor, resolveNumberFieldInputStepperState, resolveNumberFieldTypedValue, inferNumberFieldEditCaret, resolveNumberFieldHoldInterval, stepNumberFieldInput, trimNumberFieldLeadingZeros, } from "@hjmds/design-contracts/components/number-field";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text as NativeText, TextInput, View, } from "react-native";
import Minus from "lucide-react-native/icons/minus";
import Plus from "lucide-react-native/icons/plus";
import { useControllableState } from "./internal/state.js";
import { logicalTextAlign, minimumTargetStyle, resolveNativeFontStyle, resolveNativeTextScaleProps, } from "./internal/styles.js";
import { useHjmNativeTheme } from "./provider.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { useHaptics } from "./internal/haptics.js";
import { FieldInsideColumn, FieldMessage, fieldCaretProps, fieldFramePress, keyboardDoneProps, singleLineEditorLineHeight, useFieldControlFrame, webEditorReset } from "./internal/field-frame.js";
import { setInputVisibilityFrame } from "./internal/field-visibility.js";
function valueToInput(value) {
    return value === null ? "" : String(value);
}
function defaultInputMode(min, step) {
    if (min < 0)
        return "text";
    return Number.isInteger(step) ? "numeric" : "decimal";
}
/**
 * One −/+ button. A press steps once; holding steps again and again, faster each time, until the finger lifts, the
 * value reaches its end or the field locks. Only the fill answers a press: a moving box under a repeated tap is noise.
 */
function Stepper({ icon, label, disabled, width, edge, onStep }) {
    const { palette, tokens } = useHjmNativeTheme();
    const timer = useRef(null);
    const repeated = useRef(false);
    // Each repeat steps from the value the previous one rendered.
    const step = useRef(onStep);
    step.current = onStep;
    const stop = () => { if (timer.current !== null)
        clearTimeout(timer.current); timer.current = null; };
    const repeat = (count) => {
        repeated.current = true;
        timer.current = setTimeout(() => repeat(count + 1), resolveNumberFieldHoldInterval(count));
        step.current();
    };
    // Reaching the end disables the button under the finger, and then no release arrives.
    useEffect(() => { if (disabled) {
        stop();
        repeated.current = false;
    } }, [disabled]);
    useEffect(() => stop, []);
    return (_jsx(Pressable, { accessibilityLabel: label, accessibilityRole: "button", accessibilityState: { disabled }, disabled: disabled, onPressIn: () => {
            stop();
            repeated.current = false;
            timer.current = setTimeout(() => repeat(0), numberFieldRecipe.stepper.hold.delay);
        }, onPressOut: () => {
            stop();
            // A hold that ends off the button gets no onPress to clear this, and an assistive activation has no press-in.
            setTimeout(() => { repeated.current = false; }, 0);
        }, 
        // The release that ends a hold is not another step.
        onPress: () => { if (!repeated.current)
            onStep(); }, hitSlop: { top: numberFieldRecipe.frame.borderWidth, bottom: numberFieldRecipe.frame.borderWidth }, style: ({ pressed }) => [
            minimumTargetStyle,
            {
                // The fill reaches the frame, and the glyph keeps the frame's inset like the text of the field above it.
                ...(edge === "start"
                    ? { alignItems: "flex-start", paddingStart: numberFieldRecipe.stepperless.paddingHorizontal }
                    : { alignItems: "flex-end", paddingEnd: numberFieldRecipe.stepperless.paddingHorizontal }),
                alignSelf: "stretch",
                backgroundColor: pressed ? resolveColorReference(numberFieldRecipe.stepper.pressedBackground, palette) : "transparent",
                borderRadius: tokens.radius[numberFieldRecipe.frame.radius] - numberFieldRecipe.frame.borderWidth,
                justifyContent: "center",
                opacity: disabled ? numberFieldRecipe.states.disabledOpacity : 1,
                width,
            },
        ], children: _jsx(LucideGlyph, { icon: icon, size: glyph.sm, color: resolveColorReference(numberFieldRecipe.stepper.color, palette) }) }));
}
/** Expo-independent exact numeric input sharing the Web range/step resolver. */
export const NumberField = forwardRef(function NumberField({ label, min, max, step, stepperStep, value, defaultValue = null, onValueChange, onDraftValidityChange, description, error, required = false, disabled = false, readOnly = false, size = "medium", decrementLabel, incrementLabel, accessibilityLabel, accessibilityHint, getValueText, inputMode, grouping = numberFieldRecipe.defaults.grouping, stepperVisibility = numberFieldRecipe.defaults.stepperVisibility, layoutStyle, onBlur, onChange, onFocus, onSubmitEditing, onSelectionChange, ...inputProps }, forwardedRef) {
    assertNoRemovedStyleProps("NumberField", inputProps, ["inputStyle", "containerStyle"]);
    const { colors, environment, keyboardDoneLabel, textScaling, tokens } = useHjmNativeTheme();
    const haptics = useHaptics();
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
        ...(stepperStep === undefined ? {} : { stepperStep }),
    });
    const recipe = numberFieldRecipe.sizes[size];
    const steppers = stepperVisibility === "visible";
    const [draft, setDraft] = useState(() => valueToInput(currentValue));
    const [focused, setFocused] = useState(false);
    const stepper = resolveNumberFieldInputStepperState(draft, descriptor);
    const frame = useFieldControlFrame({ focused: focused && !disabled, invalid: Boolean(error), minHeight: recipe.minHeight,
        // Without steppers the frame is a TextField's: its inset, and the label inside (fieldRecipe.inside).
        ...(steppers ? { paddingHorizontal: 0 } : { inside: true }) });
    // A keyboard host reveals the whole field (label, frame, support or error line), as for TextField: revealing the
    // editor alone left the error under a sheet's footer. The editor maps to this frame (setInputVisibilityFrame).
    const fieldFrameRef = useRef(null);
    const editorRef = useRef(null);
    const attachEditor = useCallback((node) => {
        if (editorRef.current)
            setInputVisibilityFrame(editorRef.current, null);
        editorRef.current = node;
        if (node)
            setInputVisibilityFrame(node, fieldFrameRef);
        if (typeof forwardedRef === "function")
            forwardedRef(node);
        else if (forwardedRef)
            forwardedRef.current = node;
    }, [forwardedRef]);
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
    // Text that reports no value (min 1 holding "0", min 10 while "1" is typed toward "15") leaves the owner with the
    // value from before it, and a save pressed with the keyboard up stored that value under the shown text (2026-12-20
    // Utilverse QA round 35 B: 0 shown, 1 saved). The field cannot report the text (it is outside the range) nor settle
    // it (more digits may still bring it in), so it tells the owner the text is not a value yet. Derived from the draft,
    // so typing, blur's correction and an outside value change all move it the same way.
    // Typing never leaves text past a bound (it is refused or settles), so `settle` here is a given value outside the range.
    const typed = resolveNumberFieldTypedValue(draft, descriptor);
    const draftValid = typed !== undefined && !typed.settle;
    const draftValidityListener = useRef(onDraftValidityChange);
    draftValidityListener.current = onDraftValidityChange;
    const reportedDraftValidity = useRef(true);
    useEffect(() => {
        if (reportedDraftValidity.current === draftValid)
            return;
        reportedDraftValidity.current = draftValid;
        draftValidityListener.current?.(draftValid);
    }, [draftValid]);
    // Typed text reports the value blur would commit as it is typed, keeping the text (off-grid 62.47 at step 0.1
    // reports 62.5 and still shows 62.47 until blur). Inside a form whose taps keep the keyboard
    // (keyboardShouldPersistTaps, as in every HJM ScreenLayout and Sheet) pressing a button does not blur the field, so
    // a submit button gated or read on the value saw the value from before the typing (2026-12-08 Utilverse: 기록하기
    // stayed disabled after 12000 until the field lost focus; 2026-12-19 round 29: 62.47 saved as the last on-grid 62.4).
    // On Web the press blurs the field first.
    // Grouping is display only: `draft` stays the separator-free text the parser reads, and `shown` is what the input
    // holds. A regrouped edit sets the caret once (`pendingCaret`) and lets go at the next selection event, so the
    // person can still move it: a fixed `selection` prop would snap every caret move back (RN TextInput re-applies a
    // `selection` that differs from the last native one). iOS keeps the caret's distance from the end on its own, but
    // Android keeps its index, which put the caret before the digit just typed once a comma appeared to its left.
    const grouped = grouping === "thousands";
    const shown = grouped ? groupNumberFieldDraft(draft) : draft;
    const shownRef = useRef(shown);
    shownRef.current = shown;
    const [pendingCaret, setPendingCaret] = useState(null);
    // The caret after the edit, from the change event RN hands to `onChange` just before `onChangeText`.
    const editCaret = useRef(undefined);
    const typeDraft = (typed) => {
        const caret = editCaret.current;
        editCaret.current = undefined;
        let text = typed;
        if (grouped) {
            const edit = editGroupedNumberFieldText(shownRef.current, typed, caret);
            text = edit.draft;
            if (isNumberFieldEditRefused(draft, text, descriptor))
                return;
            setPendingCaret(edit.text === typed ? null : edit.caret);
        }
        else {
            // Leading zeros go at once (the grouped edit does the same): iOS keeps the caret's distance from the end and
            // Android clamps it, so either way it stays after the digit just typed.
            text = trimNumberFieldLeadingZeros(typed, inferNumberFieldEditCaret(shownRef.current, typed));
            // `value` stays, and RN's TextInput writes it back over the refused digits.
            if (isNumberFieldEditRefused(draft, text, descriptor))
                return;
        }
        setDraft(text);
        if (disabled || readOnly)
            return;
        // The value blur would commit, reported now (resolveNumberFieldTypedValue): off-grid text keeps its draft and
        // reports its nearest grid value; text past a bound that more typing only moves from settles on that bound.
        const reported = resolveNumberFieldTypedValue(text, descriptor);
        if (reported === undefined)
            return;
        typedValue.current = reported.value;
        if (reported.settle) {
            setDraft(valueToInput(reported.value));
            if (grouped)
                setPendingCaret(groupNumberFieldDraft(valueToInput(reported.value)).length);
        }
        if (!Object.is(reported.value, currentValue))
            setCurrentValue(reported.value);
    };
    const restoreOrDisplay = (next) => {
        setDraft(valueToInput(controlled ? currentValue : next));
    };
    const commitDraft = () => {
        typedValue.current = undefined;
        // Leaving a field nobody typed in reports nothing: a given value off the grid or outside the range stays as given.
        if (disabled || readOnly || draft === valueToInput(currentValue))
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
        // A held stepper plays one per step and falls silent at the limit, where the value stops changing.
        if (!Object.is(next, currentValue)) {
            haptics("selection");
            setCurrentValue(next);
        }
        restoreOrDisplay(next);
    };
    const unavailable = disabled || readOnly;
    const visibleLabel = `${label}${required ? " *" : ""}`;
    const hint = accessibilityHint ?? error ?? description;
    const parsedDraft = parseNumberFieldInput(draft);
    const announcedValue = typeof parsedDraft === "number" && parsedDraft >= min && parsedDraft <= max
        ? parsedDraft
        : currentValue;
    // Without `text`, UIKit turns min/max/now into a percentage of the range and
    // announced "20%" for a quantity of 2 (2026-09-30 audit). A number field's
    // value is the number itself, so fall back to the same string the field shows.
    const valueText = announcedValue === null
        ? undefined
        : getValueText?.(announcedValue) ?? (parsedDraft === announcedValue ? shown.trim() : grouped ? groupNumberFieldDraft(valueToInput(announcedValue)) : valueToInput(announcedValue));
    const accessibilityValue = {
        min,
        max,
        // The platforms expect `now` inside min–max; `text` carries the value itself.
        ...(announcedValue === null ? {} : { now: Math.min(max, Math.max(min, announcedValue)) }),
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
    // The frame owns the height; what it holds fills the room its border leaves (a full minHeight here drew 46 and 54).
    const innerMinHeight = recipe.minHeight - 2 * numberFieldRecipe.frame.borderWidth;
    const valueType = tokens.typography[steppers ? recipe.textVariant : fieldRecipe.inside.textVariant];
    const editor = (_jsx(TextInput, { keyboardAppearance: environment.theme, 
        // Focus selects the value, as iOS number fields do: a tap put the caret where it landed, usually before a
        // centred "20", so typing 1 made "120" or "201" instead of replacing it (2026-12-18 Utilverse QA round 17).
        // Before inputProps, so a caller can still turn it off.
        selectTextOnFocus: true, ...fieldCaretProps(colors), ...keyboardDoneProps(keyboardDoneLabel), ...inputProps, ...actionProps, ...scaledText([
            {
                color: colors.text,
                ...(steppers ? { flex: 1 } : {}),
                fontSize: valueType.fontSize,
                fontWeight: valueType.fontWeight,
                fontVariant: ["tabular-nums"],
                ...singleLineEditorLineHeight(valueType.lineHeight),
                minHeight: steppers ? innerMinHeight : Math.ceil(valueType.lineHeight * textScaling.scale),
                paddingHorizontal: steppers ? recipe.paddingHorizontal : 0,
                paddingVertical: 0,
                textAlign: steppers ? "center" : logicalTextAlign(environment.direction),
                ...webEditorReset,
            },
        ], inputProps.allowFontScaling), ref: attachEditor, accessibilityHint: hint, accessibilityLabel: accessibilityLabel ?? visibleLabel, accessibilityRole: "text", accessibilityState: { disabled }, accessibilityValue: accessibilityValue, editable: !disabled, readOnly: readOnly, inputMode: inputMode ?? defaultInputMode(min, descriptor.step), multiline: false, onChange: (event) => {
            editCaret.current = event.nativeEvent.selection?.end;
            onChange?.(event);
        }, onChangeText: typeDraft, onFocus: (event) => {
            setFocused(true);
            onFocus?.(event);
        }, onBlur: (event) => {
            setFocused(false);
            commitDraft();
            onBlur?.(event);
        }, onSubmitEditing: (event) => {
            commitDraft();
            onSubmitEditing?.(event);
        }, onSelectionChange: (event) => {
            if (pendingCaret !== null)
                setPendingCaret(null);
            onSelectionChange?.(event);
        }, ...(pendingCaret === null ? {} : { selection: { start: pendingCaret, end: pendingCaret } }), placeholderTextColor: colors.textWeak, value: shown }));
    return (_jsxs(View, { ref: fieldFrameRef, collapsable: false, style: [{ gap: numberFieldRecipe.support.gap }, layoutStyle], children: [steppers ? _jsx(NativeText, { ...scaledText([
                    tokens.typography[numberFieldRecipe.support.label.textVariant],
                    {
                        color: colors.textBody,
                        fontWeight: numberFieldRecipe.support.label.fontWeight,
                        // fieldRecipe.disabledScope: the label fades with the control (it stayed at full
                        // contrast before 2026-10-06, while Web faded it); support text does not.
                        opacity: disabled ? numberFieldRecipe.states.disabledOpacity : 1,
                        textAlign: logicalTextAlign(environment.direction),
                    },
                ]), children: visibleLabel }) : null, _jsxs(View, { ...fieldFramePress(!steppers && !disabled, editorRef), style: { ...frame.style, opacity: disabled ? numberFieldRecipe.states.disabledOpacity : 1 }, children: [steppers ? _jsx(Stepper, { edge: "start", icon: Minus, label: decrementLabel, disabled: unavailable || stepper.decrementDisabled, width: recipe.stepperDiameter, onStep: () => stepValue("decrement") }) : null, steppers ? editor : _jsx(FieldInsideColumn, { label: visibleLabel, color: frame.labelColor, children: editor }), steppers ? _jsx(Stepper, { edge: "end", icon: Plus, label: incrementLabel, disabled: unavailable || stepper.incrementDisabled, width: recipe.stepperDiameter, onStep: () => stepValue("increment") }) : null, frame.ring] }), _jsx(FieldMessage, { ...(error === undefined ? {} : { error }), ...(description === undefined ? {} : { supportText: description }) })] }));
});
//# sourceMappingURL=number-field.js.map